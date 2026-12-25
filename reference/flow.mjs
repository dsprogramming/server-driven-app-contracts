// How an app reads a flow, moves through it, and calculates the estimate; docs/FLOW.md says the same in words.

import { readFileSync } from "node:fs";
import { compare, decimalsOf, wholeProduct } from "./decimal.mjs";
import { problems } from "./schema.mjs";

const load = (name) => JSON.parse(readFileSync(new URL(`../contract/${name}`, import.meta.url), "utf8"));

export const vocabulary = load("vocabulary.json");
export const flowSchema = load("flow.v2.schema.json");

const ASKS_NOTHING = new Set(["info", "summary"]);

export const asks = (step) => !ASKS_NOTHING.has(step.type);

/** The steps whose answers the estimate needs. */
export const factorsOf = (step) => (step.params.estimate?.factors ?? []).map((factor) => factor.step);

/** Returns `{ revision, language, steps, skipped }`, or `{ error }` when the app cannot use the flow. */
export function readFlow(document) {
  if (typeof document !== "object" || document === null || Array.isArray(document)) return { error: "malformed" };
  if (document.version !== 2) return { error: "unsupported_version" };
  for (const field of ["revision", "language"]) {
    if (problems(flowSchema, document[field], { at: `#/properties/${field}` }).length > 0) return { error: "malformed" };
  }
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
  if (!hasValidStructure(steps)) return { error: "invalid_structure" };
  return { revision: document.revision, language: document.language, steps, skipped };
}

const hasValidID = (raw) => problems(flowSchema, raw?.id, { at: "#/$defs/id" }).length === 0;

function hasValidStructure(steps) {
  const last = steps.at(-1);
  return last?.type === "summary" && !last.when && steps.filter((step) => step.type === "summary").length === 1;
}

const hasRepeats = (list) => new Set(list.map((item) => item.id)).size !== list.length;

/** The step without icons and pictures that are no names at all, because decoration never stops a step. */
function withoutOddPictures(value) {
  if (Array.isArray(value)) return value.map(withoutOddPictures);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key, field]) => !["icon", "picture"].includes(key) || problems(flowSchema, field, { at: "#/$defs/id" }).length === 0)
    // The keys of `by` are the IDs of options, and an option may be called "icon".
    .map(([key, field]) => [key, key === "by" ? field : withoutOddPictures(field)]));
}

function readStep(raw, earlier, skipped) {
  const malformed = { reason: "malformed" };
  const unsupported = { reason: "unsupported" };

  if (!hasValidID(raw) || typeof raw.type !== "string") return malformed;
  // The type and the format are judged first: an app cannot say whether the parameters of something it does not know are right.
  if (!vocabulary.stepTypes.includes(raw.type)) return unsupported;
  const format = raw.type === "input" ? raw.params?.format : undefined;
  if (typeof format === "string" && !vocabulary.formats.includes(format)) return unsupported;

  const step = withoutOddPictures(raw);
  if (problems(flowSchema, step, { at: "#/$defs/step", tolerant: true }).length > 0) return malformed;
  step.params ??= {};

  const names = [...factorsOf(step), ...(step.when ?? []).map((condition) => condition.step)];
  if (names.some((name) => skipped.some((item) => item.step === name))) return { reason: "dependency_skipped" };

  const find = (id) => earlier.find((item) => item.id === id);
  for (const { step: id, isOneOf } of step.when ?? []) {
    const source = find(id);
    if (source?.type !== "single_choice") return malformed;
    const offered = source.params.options.map((option) => option.id);
    if (!isOneOf.every((option) => offered.includes(option))) return malformed;
  }

  const { params } = step;
  switch (step.type) {
    case "single_choice":
      return hasRepeats(params.options) ? malformed : { step };
    case "multi_choice":
      if (hasRepeats(params.options) || params.minimumSelected > params.options.length) return malformed;
      // The button leads back to the choice in the first condition, so without one it would lead nowhere.
      return params.changeButton && !step.when ? malformed : { step };
    case "input":
      return compare(params.minimum, params.maximum) <= 0 ? { step } : malformed;
    case "summary": {
      const isUsable = ({ step: id, by }) => {
        const source = find(id);
        // A number has to be there; a choice that is not on the path leaves the estimate as it is.
        if (source?.type === "input") return !by && !source.when;
        return source?.type === "single_choice" && by && source.params.options.every((option) => Object.hasOwn(by, option.id));
      };
      return (params.estimate?.factors ?? []).every(isUsable) ? { step } : malformed;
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
  for (const [kind, name] of picturesIn(document.steps)) {
    if (!vocabulary[`${kind}s`].includes(name)) found.push(`${name} is not a known ${kind}`);
  }
  return found;
}

/** Every icon and picture that is named anywhere in the document. */
function picturesIn(value) {
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).filter(([key]) => key !== "by").flatMap(([key, field]) =>
    (key === "icon" || key === "picture") && typeof field === "string" ? [[key, field]] : picturesIn(field));
}

/**
 * The steps this person goes through, in order.
 *
 * Only answers of steps on the path count, so an answer left behind by an earlier choice cannot open a step.
 */
export function pathOf(flow, answers) {
  const path = [];
  const isTrue = ({ step: id, isOneOf }) =>
    path.some((step) => step.id === id) && isOneOf.includes(answers[id]?.option);
  for (const step of flow.steps) {
    if ((step.when ?? []).every(isTrue)) path.push(step);
  }
  return path;
}

/** What is wrong with one answer, as a rejection code, or nothing. */
export function answerProblem(step, value) {
  const { params } = step;
  switch (step.type) {
    case "single_choice":
      return params.options.some((option) => option.id === value.option) ? undefined : "not_an_option";
    case "multi_choice": {
      const offered = params.options.map((option) => option.id);
      if (value.options.some((option) => !offered.includes(option))) return "not_an_option";
      const inOrder = offered.filter((option) => value.options.includes(option));
      if (inOrder.some((option, index) => option !== value.options[index])) return "wrong_order";
      return value.options.length < params.minimumSelected ? "too_few" : undefined;
    }
    case "input":
      if (decimalsOf(value.decimal) > params.decimals) return "too_precise";
      return compare(value.decimal, params.minimum) >= 0 && compare(value.decimal, params.maximum) <= 0
        ? undefined
        : "out_of_range";
    default:
      return "not_expected";
  }
}

/** The number on the summary, or nothing when the flow has no estimate. */
export function estimateOf(flow, answers) {
  const { estimate } = flow.steps.at(-1).params;
  if (!estimate) return undefined;
  const path = pathOf(flow, answers).map((step) => step.id);
  const factors = estimate.factors
    .filter((factor) => path.includes(factor.step))
    .map(({ step, by }) => (by ? by[answers[step].option] : answers[step].decimal));
  return wholeProduct(estimate.base, ...factors);
}
