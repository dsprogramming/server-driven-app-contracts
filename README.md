# Server-driven app contracts

The server decides what an app asks, in which order, and under which conditions; the app owns its screens and design.
One contract serves iOS, Android, the web, and the desktop, and it fits any product that leads a person through steps: onboarding, a survey, or a form.
This repository holds what the server and the apps share: the JSON that describes a flow, the JSON an app sends back with the answers, and examples that prove an app understands both.

This is not server-driven UI: a flow never says where a button stands or which colour it has.
It gives the questions, the texts, the order, the conditions, and what to calculate, and every app shows them in its own way.

The example product is RouteReady, a short setup flow for couriers; `bundle/flow.json` and most examples are about it, and the contract is not.

> **Status: version 2 of the flow and version 1 of the answers are drafts.** The iOS app already reads and writes them, the other apps follow, and both become fixed with the first tag.

| Read | To learn |
|---|---|
| [docs/FLOW.md](docs/FLOW.md) | What a flow contains, how an app reads it, and what it does with a step it does not know |
| [docs/ANSWERS.md](docs/ANSWERS.md) | What an app sends, when, and how a server judges it |

## What is here

| Path | Contents |
|---|---|
| `schemas/` | JSON Schema of both documents: what may be sent |
| `vocabulary.json` | Every step type, input format, icon, picture, and error code |
| `bundle/flow.json` | The flow built into every app, used when no other one can be read |
| `examples/` | Documents with the expected result; every app and the server test themselves against them |
| `reference/` | The rules as a small program without packages; it settles questions the words leave open |
| `check.mjs` | Proves that the schemas, the program, and the examples agree |

## Check

It needs Node 22 or newer, and nothing to install.

```bash
node check.mjs
```

## How an app uses the examples

The app copies `examples/` and `bundle/flow.json` into its repository, so its tests run without a network, and names the tag it copied.

| Folder | The test of an app |
|---|---|
| `examples/flows` | Reads `document` and gets `read`: the steps and the skipped steps, or the error |
| `examples/plans` | Walks the flow with `answers`, gets `path`, and writes exactly `document` |
| `examples/submissions` | For the server only: judges `document` and gets `verdict` |

`flow` in an example is the name of a file in `examples/flows`, and `why` says what the example proves.
`publishable` tells whether a server that knows this version of the vocabulary may send the flow.

## Versions

- **The version of a document** changes only when an old reader could misread it.
- **The tag of this repository** changes with every release: a new optional field, step type, or example is a minor release, and a new version of a document is a major one.
- A new question needs no release here: it is content of a flow, made of the known types.
- A new step type is finished when its parameters, its answer, and its examples are all here.
