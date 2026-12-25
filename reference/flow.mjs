// How an app reads a flow, moves through it, and calculates the estimate; docs/FLOW.md says the same in words.

import { readFileSync } from "node:fs";
import { compare, wholeProduct } from "./decimal.mjs";
import { problems } from "./schema.mjs";

const load = (name) => JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), "utf8"));

export const vocabulary = load("vocabulary.json");
export const flowSchema = load("schemas/flow.v2.schema.json");

const HOURS_IN_A_WEEK = "168";
const REFERENCES = { transportFrom: "transport_mode", areaFrom: "service_area", hoursFrom: "weekly_hours" };
const ASKS_NOTHING = new Set(["welcome", "capacity_summary"]);

export const asks = (step) => !ASKS_NOTHING.has(step.type);

/** The steps whose answers this one needs, without the step in its condition. */
export const sourcesOf = (step) =>
  Object.keys(REFERENCES).filter((name) => step.params?.[name]).map((name) => step.params[name]);

/** Returns `{ revision, steps, skipped }`, or `{ error }` when the app cannot use the flow. */
export function readFlow(document) {
  if (typeof document !== "object" || document === null || Array.isArray(document)) return { error: "malformed" };
  if (document.version !== 2) return { error: "unsupported_version" };
  if (problems(flowSchema, document.revision, { at: "#/properties/revision" }).length > 0) return { error: "malformed" };
  if (!Array.isArray(document.steps)) return { error: "malformed" };

  const ids = document.steps.map((step) => step?.id).filter((id) => typeof id === "string");
  if (new Set(ids).size !== ids.length) return { error: "duplicate_id" };

  const steps = [];
  const skipped = [];
  for (const raw of document.steps) {
    const { step, reason } = readStep(raw, steps, skipped);
    if (step) {
      steps.push(step);
      continue;
    }
    const id = hasValidID(raw) ? raw.id : undefined;
    // A step that does not say whether it is required is treated as required, because skipping it could lose a question.
    if (raw?.required !== false) return { error: "update_required", ...(id && { step: id }), reason };
    if (id) skipped.push({ step: id, reason });
  }
  return hasValidStructure(steps) ? { revision: document.revision, steps, skipped } : { error: "invalid_structure" };
}

const hasValidID = (raw) => problems(flowSchema, raw?.id, { at: "#/$defs/id" }).length === 0;

function hasValidStructure(steps) {
  const only = (type, index) =>
    steps.filter((step) => step.type === type).length === 1 && steps.at(index).type === type && !steps.at(index).when;
  return steps.length > 1 && only("welcome", 0) && only("capacity_summary", -1);
}

function readStep(raw, earlier, skipped) {
  const malformed = { reason: "malformed" };
  const unsupported = { reason: "unsupported" };

  if (!hasValidID(raw) || typeof raw.type !== "string") return malformed;
  // The type is judged first: an app cannot say whether the parameters of a step it does not know are right.
  if (!vocabulary.stepTypes.includes(raw.type)) return unsupported;
  if (problems(flowSchema, raw, { at: "#/$defs/step", tolerant: true }).length > 0) return malformed;

  const step = { id: raw.id, type: raw.type, required: raw.required, params: { ...raw.params } };
  if (raw.when) step.when = { step: raw.when.step, is: raw.when.is };

  const names = [...sourcesOf(step), ...(step.when ? [step.when.step] : [])];
  if (names.some((name) => skipped.some((item) => item.step === name))) return { reason: "dependency_skipped" };

  if (step.when) {
    const source = earlier.find((item) => item.id === step.when.step);
    if (!source?.published?.includes(step.when.is)) return malformed;
  }
  const sources = {};
  for (const [name, type] of Object.entries(REFERENCES)) {
    if (!step.params[name]) continue;
    const source = earlier.find((item) => item.id === step.params[name]);
    if (source?.type !== type) return malformed;
    // A step may lean on a conditional one only under the same condition, or it could be shown without the answer.
    if (source.when && !(step.when?.step === source.when.step && step.when.is === source.when.is)) return malformed;
    sources[name] = source;
  }

  const covers = (map, source) => source.params.options.every((option) => Object.hasOwn(map, option));
  switch (step.type) {
    case "transport_mode":
    case "service_area": {
      step.published = raw.params.options;
      step.params.options = raw.params.options.filter((option) => vocabulary.options[step.type].includes(option));
      return step.params.options.length > 0 ? { step } : unsupported;
    }
    case "equipment_readiness": {
      const { items } = step.params;
      if (!covers(items, sources.transportFrom)) return malformed;
      const offered = sources.transportFrom.params.options.flatMap((option) => items[option]);
      return offered.every((item) => vocabulary.equipmentItems.includes(item)) ? { step } : unsupported;
    }
    case "weekly_hours": {
      const { minimum, maximum } = step.params;
      return compare(minimum, maximum) <= 0 && compare(maximum, HOURS_IN_A_WEEK) <= 0 ? { step } : malformed;
    }
    case "capacity_summary": {
      const { transportMultipliers, areaMultipliers } = step.params;
      if (!covers(transportMultipliers, sources.transportFrom)) return malformed;
      if (sources.areaFrom && !covers(areaMultipliers, sources.areaFrom)) return malformed;
      return { step };
    }
    default:
      return { step };
  }
}

/** What stops a server from publishing this flow; an app may still be able to read it. */
export function publishingProblems(document) {
  const found = problems(flowSchema, document);
  const read = readFlow(document);
  if (read.error) return [...found, `an app would answer ${read.error}`];
  for (const { step, reason } of read.skipped) found.push(`${step} would be skipped: ${reason}`);
  for (const step of read.steps) {
    const ignored = (step.published ?? []).filter((option) => !step.params.options.includes(option));
    if (ignored.length > 0) found.push(`${step.id} would lose ${ignored.join(", ")}`);
  }
  return found;
}

/**
 * The steps this person goes through, in order.
 *
 * Only answers of steps on the path count, so an answer left behind by an earlier choice cannot open a step.
 */
export function pathOf(flow, answers) {
  const path = [];
  for (const step of flow.steps) {
    const { when } = step;
    if (!when || (path.some((item) => item.id === when.step) && answers[when.step]?.option === when.is)) path.push(step);
  }
  return path;
}

/** Stores an answer and clears every answer that was given on the basis of the old one. */
export function change(flow, answers, id, value) {
  const next = { ...answers, [id]: value };
  if (JSON.stringify(answers[id]) === JSON.stringify(value)) return next;
  // A source always comes before the steps that lean on it, so one pass also clears what leans on a cleared answer.
  const stale = new Set([id]);
  for (const step of flow.steps) {
    if (!sourcesOf(step).some((source) => stale.has(source))) continue;
    delete next[step.id];
    stale.add(step.id);
  }
  return next;
}

/** What is wrong with one answer, as a rejection code, or nothing. */
export function answerProblem(step, value, answers) {
  switch (step.type) {
    case "transport_mode":
    case "service_area":
      return step.params.options.includes(value.option) ? undefined : "not_an_option";
    case "equipment_readiness": {
      const needed = step.params.items[answers[step.params.transportFrom]?.option] ?? [];
      const same = needed.length === value.items.length && needed.every((item, index) => item === value.items[index]);
      return same ? undefined : "items_mismatch";
    }
    case "weekly_hours": {
      const { minimum, maximum } = step.params;
      return compare(value.hours, minimum) >= 0 && compare(value.hours, maximum) <= 0 ? undefined : "out_of_range";
    }
    default:
      return "not_expected";
  }
}

export function weeklyStops(flow, answers) {
  const { params } = flow.steps.at(-1);
  const factors = [
    answers[params.hoursFrom].hours,
    params.baseStopsPerHour,
    params.transportMultipliers[answers[params.transportFrom].option],
  ];
  if (params.areaFrom) factors.push(params.areaMultipliers[answers[params.areaFrom].option]);
  return wholeProduct(...factors);
}
