# Prompt: find outdated sentences

`map.mjs` keeps the tables, the diagrams, and the short blocks up to date; it does not read ordinary sentences.
This prompt finds the sentences that became false after a platform, a release, or a version changed.

1. Change [`product.json`](product.json) and run `map.mjs` first, because the prompt trusts them.
2. Open a coding agent in the checkout of this repository.
3. Paste the prompt, and replace the last line with the folders of the other checkouts.

The agent only reports; a person decides what to change.

```text
Find sentences about the product that are no longer true. Change nothing: no edits, commits, or GitHub writes.

Sources of truth, in this order:
1. The code, configuration, tags, and releases of the repository a sentence is about.
2. product/product.json in this repository, for platforms, statuses, releases, flow versions, and the Appium suite.
3. The contract in this repository, for step types, formats, and counts of examples.
If two sources disagree, report that first, because the text cannot be corrected before it is settled.

Preparation:
- Run `node product/map.mjs --check` and `node product/map.mjs --releases`, and stop if one of them reports a difference.
- For each checkout, run `git status -sb` and `git fetch`. Read the text of `origin/main`, for example with `git show origin/main:README.md`, so an unfinished branch is not judged.

Read the README and every tracked Markdown file under docs/ of each repository. Skip:
- the text between `product-map:start` and `product-map:end`, which the script writes;
- changelogs, dated decisions, and released notes, which describe their own time;
- files copied from another repository, such as handbook scripts and contract copies;
- examples in code blocks, unless a command or a name in them no longer works.

Check each sentence that says something about:
- which platforms exist, are planned, or are tested, and what "both", "all", "only", or a number of apps now means;
- a release, a tag, a version of the flow, the answers, or the contract;
- a repository by name or link, including an old name, whether GitHub redirects it or no longer finds it;
- counts of scenarios, tests, languages, examples, or steps;
- what is "not yet", "planned", "coming", "currently", or "will" be done;
- a file, folder, script, or command that must exist.

For every suspect, open the source of truth and prove the sentence false. Do not report a sentence that is only unclear, badly styled, or short of detail.
An app can support an older version than the newest one on purpose: that is false only if the text claims something else.

Report one table, with the most misleading sentence first:
| Repository, file and line | Sentence now | Why it is false, with the source | Corrected sentence |
Keep the language of the file in the corrected sentence. If the file has a translation, give a row for each language.
Then list, separately:
- sentences you could not verify, and what would settle them;
- the files you read and the ones you could not read.
If nothing is outdated, say so; do not look for something to fill the table.

Repositories: <folders of the other checkouts>
```
