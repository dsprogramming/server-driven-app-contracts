// How an app writes the answers and how a server judges them; docs/ANSWERS.md says the same in words.

import { readFileSync } from "node:fs";
import { shortest } from "./decimal.mjs";
import { answerProblem, asks, pathOf, readFlow, weeklyStops } from "./flow.mjs";
import { problems } from "./schema.mjs";

export const answersSchema = JSON.parse(
  readFileSync(new URL("../schemas/answers.v1.schema.json", import.meta.url), "utf8"),
);

/** The document an app sends for a finished plan. */
export function writeAnswers({ flow, answers, submissionId, client }) {
  const asked = pathOf(flow, answers).filter(asks);
  return {
    version: 1,
    submissionId,
    flow: { version: 2, revision: flow.revision },
    client,
    answers: asked.map((step) => ({ step: step.id, type: step.type, value: written(step, answers) })),
    skipped: flow.skipped,
    shown: { weeklyStops: weeklyStops(flow, answers) },
  };
}

function written(step, answers) {
  const value = answers[step.id];
  if (step.type === "weekly_hours") return { hours: shortest(value.hours) };
  if (step.type !== "equipment_readiness") return value;
  // The order of the flow, not the order of the taps, so that the same answers always give the same text.
  const listed = step.params.items[answers[step.params.transportFrom].option];
  return { items: listed.filter((item) => value.items.includes(item)) };
}

/** Returns `{ accepted, weeklyStops, shownMatches }`, or `{ error }` with the step and the code when an answer is wrong. */
export function judgeAnswers(published, document) {
  if (problems(answersSchema, document).length > 0) return { error: "malformed" };
  const flow = readFlow(published);
  if (document.flow.revision !== flow.revision) return { error: "flow_out_of_date" };
  const rejected = (step, code) => ({ error: "rejected", step, code });

  const skipped = new Set(document.skipped.map((item) => item.step));
  for (const id of skipped) {
    const step = published.steps.find((item) => item.id === id);
    if (!step) return rejected(id, "not_expected");
    if (step.required) return rejected(id, "skipped_required");
  }

  const answers = Object.fromEntries(document.answers.map(({ step, value }) => [step, value]));
  const expected = pathOf(flow, answers).filter((step) => asks(step) && !skipped.has(step.id));

  const seen = new Set();
  for (const { step: id, type } of document.answers) {
    const step = expected.find((item) => item.id === id);
    if (!step || seen.has(id)) return rejected(id, "not_expected");
    if (step.type !== type) return rejected(id, "wrong_type");
    seen.add(id);
  }
  const missing = expected.find((step) => !seen.has(step.id));
  if (missing) return rejected(missing.id, "missing");
  const misplaced = document.answers.find(({ step }, index) => expected[index].id !== step);
  if (misplaced) return rejected(misplaced.step, "wrong_order");
  for (const step of expected) {
    const code = answerProblem(step, answers[step.id], answers);
    if (code) return rejected(step.id, code);
  }

  const stops = weeklyStops(flow, answers);
  return { accepted: true, weeklyStops: stops, shownMatches: stops === document.shown.weeklyStops };
}
