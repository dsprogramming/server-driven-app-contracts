#!/usr/bin/env node
// Proves that the schemas, the reference program, and the examples agree; run it with: node reference/check.mjs

import { readFileSync, readdirSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { answersSchema, judgeAnswers, writeAnswers } from "./answers.mjs";
import { asks, flowSchema, pathOf, publishingProblems, readFlow, vocabulary } from "./flow.mjs";
import { problems } from "./schema.mjs";

const load = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const names = (folder) =>
  readdirSync(new URL(`../examples/${folder}/`, import.meta.url)).filter((file) => file.endsWith(".json")).sort();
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
    accepted: true, ...document.shown, shownMatches: true,
  });
}

for (const { at, flow, document, verdict } of examples("submissions")) {
  same(at, "the verdict", judgeAnswers(flowOf(flow), document), verdict);
  if (verdict.error) met.submissionErrors.add(verdict.error);
  if (verdict.code) met.rejectionCodes.add(verdict.code);
}

for (const [list, seen] of Object.entries(met)) same("contract/vocabulary.json", `examples cover ${list}`, [...seen].sort(), [...vocabulary[list]].sort());

const bundled = load("contract/built-in-flow.json");
same("contract/built-in-flow.json", "can be published", publishingProblems(bundled), []);
same("contract/built-in-flow.json", "has the steps of the full example", bundled.steps, flowOf("full").steps);
const described = Object.keys(flowSchema.$defs).filter((name) => vocabulary.stepTypes.includes(name));
same("contract/flow.v2.schema.json", "describes every step type", described, vocabulary.stepTypes);
const asked = vocabulary.stepTypes.filter((type) => asks({ type }));
same("contract/answers.v1.schema.json", "knows every step that asks", answersSchema.$defs.answer.properties.type.enum, asked);
same("contract/answers.v1.schema.json", "knows every skip reason", answersSchema.properties.skipped.items.properties.reason.enum, vocabulary.skipReasons);

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
for (const folder of ["flows", "plans", "submissions"]) {
  const count = readme.match(new RegExp(`\\[\`examples/${folder}\`\\]\\(examples/${folder}\\) \\| (\\d+) \\|`))?.[1];
  same("README.md", `counts the ${folder}`, Number(count), names(folder).length);
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  console.error(`\n${failures.length} of ${checks} checks failed.`);
  process.exit(1);
}
const count = ["flows", "plans", "submissions"].map((folder) => `${names(folder).length} ${folder}`);
console.log(`${checks} checks passed on ${count.join(", ")}.`);
