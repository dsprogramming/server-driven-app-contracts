// How an app writes the answers and how a server judges them; docs/ANSWERS.md says the same in words.

import { readFileSync } from "node:fs";
import { shortest } from "./decimal.mjs";
import { answerProblem, asks, estimateOf, factorsOf, pathOf, readFlow } from "./flow.mjs";
import { problems } from "./schema.mjs";

export const answersSchema = JSON.parse(
  readFileSync(new URL("../contract/answers.v1.schema.json", import.meta.url), "utf8"),
);

/** The document an app sends for a finished plan. */
export function writeAnswers({ flow, answers, submissionId, client }) {
  const asked = pathOf(flow, answers).filter(asks);
  const estimate = estimateOf(flow, answers);
  return {
    version: 1,
    submissionId,
    flow: { version: 2, revision: flow.revision, language: flow.language },
    client,
    answers: asked.map((step) => ({ step: step.id, type: step.type, value: written(step, answers[step.id]) })),
    skipped: flow.skipped,
    shown: estimate === undefined ? {} : { estimate },
  };
}

function written(step, value) {
  if (step.type === "input") return { decimal: shortest(value.decimal) };
  if (step.type !== "multi_choice") return value;
  // The order of the flow, not the order of the taps, so that the same answers always give the same text.
  const offered = step.params.options.map((option) => option.id);
  return { options: offered.filter((option) => value.options.includes(option)) };
}

/** Returns `{ accepted, estimate, shownMatches }`, or `{ error }` with the step and the code when an answer is wrong. */
export function judgeAnswers(published, document) {
  if (problems(answersSchema, document).length > 0) return { error: "malformed" };
  const flow = readFlow(published);
  if (document.flow.revision !== flow.revision) return { error: "flow_out_of_date" };
  const rejected = (step, code) => ({ error: "rejected", step, code });

  const skipped = new Set(document.skipped.map((item) => item.step));
  for (const id of skipped) {
    const step = published.steps.find((item) => item.id === id);
    if (!step) return rejected(id, "not_expected");
    const isNeeded = step.required || factorsOf(flow.steps.at(-1)).includes(id);
    if (isNeeded) return rejected(id, "skipped_required");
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
    const code = answerProblem(step, answers[step.id]);
    if (code) return rejected(step.id, code);
  }

  const estimate = estimateOf(flow, answers);
  return {
    accepted: true,
    ...(estimate !== undefined && { estimate }),
    shownMatches: estimate === document.shown.estimate,
  };
}
