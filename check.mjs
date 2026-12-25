#!/usr/bin/env node
// Proves that the schemas, the reference program, and the examples agree; run it with: node check.mjs

import { readFileSync, readdirSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { answersSchema, judgeAnswers, writeAnswers } from "./reference/answers.mjs";
import { asks, change, pathOf, publishingProblems, readFlow, vocabulary } from "./reference/flow.mjs";
import { problems } from "./reference/schema.mjs";

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const names = (folder) =>
  readdirSync(new URL(`examples/${folder}/`, import.meta.url)).filter((file) => file.endsWith(".json")).sort();
const examples = (folder) =>
  names(folder).map((file) => ({ at: `examples/${folder}/${file}`, ...load(`examples/${folder}/${file}`) }));

let checks = 0;
const failures = [];
function same(at, what, actual, expected) {
  checks += 1;
  if (isDeepStrictEqual(actual, expected)) return;
  failures.push(`${at}: ${what}\n    expected ${JSON.stringify(expected)}\n    actual   ${JSON.stringify(actual)}`);
}

const flowOf = (name) => load(`examples/flows/${name}.json`).document;
const met = { skipReasons: new Set(), flowErrors: new Set(), submissionErrors: new Set(), rejectionCodes: new Set() };

for (const { at, document, publishable, read } of examples("flows")) {
  const actual = readFlow(document);
  if (read.error) {
    same(at, "what the app answers", actual, read);
    met.flowErrors.add(read.error);
    if (read.reason) met.skipReasons.add(read.reason);
  } else {
    same(at, "the steps", actual.steps?.map((step) => step.id) ?? actual, read.steps);
    same(at, "the skipped steps", actual.skipped, read.skipped);
    for (const [id, options] of Object.entries(read.options ?? {})) {
      same(at, `the options of ${id}`, actual.steps?.find((step) => step.id === id)?.params.options, options);
    }
  }
  const found = publishingProblems(document);
  same(at, `whether a server may publish it (${found.join("; ") || "no problems"})`, found.length === 0, publishable);
}

for (const { at, flow, submissionId, client, answers, path, document } of examples("plans")) {
  const read = readFlow(flowOf(flow));
  const written = writeAnswers({ flow: read, answers, submissionId, client });
  same(at, "the path", pathOf(read, answers).map((step) => step.id), path);
  same(at, "the document", written, document);
  same(at, "the document as text", JSON.stringify(written), JSON.stringify(document));
  same(at, "the schema", problems(answersSchema, document), []);
  same(at, "the server", judgeAnswers(flowOf(flow), document), {
    accepted: true, weeklyStops: document.shown.weeklyStops, shownMatches: true,
  });
}

for (const { at, flow, before, change: { step, value }, after } of examples("changes")) {
  same(at, "the answers after the change", change(readFlow(flowOf(flow)), before, step, value), after);
}

for (const { at, flow, document, verdict } of examples("submissions")) {
  same(at, "the verdict", judgeAnswers(flowOf(flow), document), verdict);
  if (verdict.error) met.submissionErrors.add(verdict.error);
  if (verdict.code) met.rejectionCodes.add(verdict.code);
}

for (const [list, seen] of Object.entries(met)) same("vocabulary.json", `examples cover ${list}`, [...seen].sort(), [...vocabulary[list]].sort());

const bundled = load("bundle/flow.json");
same("bundle/flow.json", "can be published", publishingProblems(bundled), []);
same("bundle/flow.json", "has the steps of the full example", bundled.steps, flowOf("full").steps);
const asked = vocabulary.stepTypes.filter((type) => asks({ type }));
same("answers.v1.schema.json", "knows every step that asks", answersSchema.$defs.answer.properties.type.enum, asked);
same("answers.v1.schema.json", "knows every skip reason", answersSchema.properties.skipped.items.properties.reason.enum, vocabulary.skipReasons);

if (failures.length > 0) {
  console.error(failures.join("\n"));
  console.error(`\n${failures.length} of ${checks} checks failed.`);
  process.exit(1);
}
const count = ["flows", "plans", "changes", "submissions"].map((folder) => `${names(folder).length} ${folder}`);
console.log(`${checks} checks passed on ${count.join(", ")}.`);
