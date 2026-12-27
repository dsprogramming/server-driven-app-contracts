#!/usr/bin/env node
// Shows the whole product in the README of every repository, from the one list in product.json.
//
//   node product/map.mjs                          write the full map into the README of this repository
//   node product/map.mjs --check                  fail if that map is out of date
//   node product/map.mjs --releases               ask GitHub whether the releases in product.json are the latest ones
//   node product/map.mjs android                  print the short block for the README of one repository
//   node product/map.mjs android <README>         write that block between its two marks
//   node product/map.mjs android <README> --check fail if the block is missing or out of date
//
// The short block has no versions, so a release changes only the full map and not the README of every repository.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const START = "<!-- product-map:start, written by product/map.mjs of server-driven-app-contracts -->";
const END = "<!-- product-map:end -->";
const CURRENT_FLOW = 2;
const SIGNS = { ready: "✅ Ready", "in progress": "🚧 In progress", planned: "📋 Planned" };

const product = JSON.parse(readFileSync(new URL("product.json", import.meta.url), "utf8"));
const { platforms, contract, suite, handbook } = product;
const url = (repository) => `https://github.com/${product.owner}/${repository}`;
const link = (text, repository) => (repository ? `[${text}](${url(repository)})` : text);
const list = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

const inText = ({ name, inText }) => inText ?? name;

/** Every repository that can show the short block, by the name used on the command line. */
const places = new Map([
  ...platforms.filter((platform) => platform.repository).map((platform) => [platform.id, platform.repository]),
  ["appium", suite.repository],
  ["contracts", contract.repository],
  ["handbook", handbook.repository],
]);

function stop(message) {
  console.error(message);
  process.exit(1);
}

function shortBlock(place) {
  const here = places.get(place);
  const nameOf = (text, repository) => (repository === here ? `**${text} (this repository)**` : link(text, repository));
  const built = platforms.filter((platform) => platform.repository);
  const planned = platforms.filter((platform) => !platform.repository);
  const apps = built.map(({ name, repository, status }) => nameOf(name, repository) + (status === "ready" ? "" : " 🚧"));
  return [
    `> 🌍 **One product on every platform:** ${apps.join(" · ")} · ${list(planned.map(inText))} 📋<br/>`,
    `> **What they share:** ${nameOf("one contract", contract.repository)} · ${nameOf(`one ${suite.name}`, suite.repository)} in ${list(suite.languages)} · ${nameOf(`the ${handbook.name}`, handbook.repository)}<br/>`,
    `> **[See the whole product →](${url(contract.repository)}#-the-whole-product)**`,
  ].join("\n");
}

function fullMap() {
  const rows = platforms.map(({ name, repository, stack, tests, release, flow, appium, status }) =>
    [link(name, repository), stack, tests, release && `[\`${release}\`](${url(repository)}/releases/tag/${release})`, `Version ${flow}`, appium && `\`${appium}\``, SIGNS[status]]
      .map((cell) => cell || "—")
      .join(" | "),
  );
  const arrows = platforms.map(({ id, name, status, flow }) => `    contract ${status === "ready" && flow === CURRENT_FLOW ? "-->" : "-.->"} ${id}[${name}]`);
  const tested = platforms.filter(({ appium }) => appium).map(({ id }) => `    ${id} --> suite`);
  return [
    "```mermaid",
    "flowchart LR",
    "    contract[Contract]",
    ...arrows,
    "    suite[Appium suite]",
    ...tested,
    "```",
    "",
    "A solid arrow works today; a dotted one is still to come.",
    "",
    "| Platform | Built with | Its own tests | Release | Flow | Tested by Appium | Status |",
    "|---|---|---|---|---|---|---|",
    ...rows.map((row) => `| ${row} |`),
    "",
    "| Shared by all of them | What it gives |",
    "|---|---|",
    `| ${link("Contract", contract.repository)}, this repository | What a server may ask and what an app may answer; the latest tag is \`${contract.version}\` |`,
    `| ${link(suite.name, suite.repository)} | Tests the ${list(platforms.filter(({ appium }) => appium).map(inText))} apps with the same ${suite.scenarios} scenarios, written in ${list(suite.languages)} |`,
    `| ${link(handbook.name, handbook.repository)} | The process, the documentation, and the scripts behind every repository |`,
  ].join("\n");
}

function update(path, content, check) {
  const text = readFileSync(path, "utf8");
  const [start, end] = [text.indexOf(START), text.indexOf(END)];
  if (start < 0 || end < start) stop(`${path} has no place for the map. Add these two lines where it should be:\n${START}\n${END}`);
  const updated = `${text.slice(0, start)}${START}\n${content}\n${text.slice(end)}`;
  if (updated === text) return console.log(`${path}: the map is up to date`);
  if (check) stop(`${path}: the map is out of date; run the same command without --check`);
  writeFileSync(path, updated);
  console.log(`${path}: the map is updated`);
}

async function checkReleases() {
  const stale = [];
  for (const { name, repository, release } of platforms.filter((platform) => platform.repository)) {
    const answer = await fetch(`https://api.github.com/repos/${product.owner}/${repository}/releases/latest`);
    if (!answer.ok && answer.status !== 404) stop(`GitHub answered ${answer.status} about ${repository}; nothing is known about its release`);
    const latest = answer.ok ? (await answer.json()).tag_name : undefined;
    console.log(`${name}: ${release ?? "no release"} here, ${latest ?? "no release"} on GitHub`);
    if (latest !== release) stale.push(name);
  }
  if (stale.length) stop(`Update product.json: ${list(stale)}`);
}

const flags = process.argv.slice(2).filter((argument) => argument.startsWith("--"));
const [place, readme] = process.argv.slice(2).filter((argument) => !argument.startsWith("--"));
const unknown = flags.filter((flag) => !["--check", "--releases"].includes(flag));
if (unknown.length) stop(`Unknown option: ${unknown.join(", ")}`);
if (place && !places.has(place)) stop(`Unknown repository "${place}"; known ones: ${[...places.keys()].join(", ")}`);

if (flags.includes("--releases")) await checkReleases();
else if (place && readme) update(readme, shortBlock(place), flags.includes("--check"));
else if (place) console.log(shortBlock(place));
else update(fileURLToPath(new URL("../README.md", import.meta.url)), fullMap(), flags.includes("--check"));
