<div align="center">

# 🧩 Server-Driven App Contracts

### One contract between a server and every app: the server decides what an app asks, in which order, and under which conditions

The app owns its screens and design; the server owns the questions, the texts, and the logic between them.<br/>
JSON Schemas, a small reference program, and shared examples that every client and the server test themselves against.

**[The flow](docs/FLOW.md)** ·
**[The answers](docs/ANSWERS.md)** ·
**[Examples](#-examples)** ·
**[Who uses it](#-who-uses-it)** ·
**[Check it](#-check-it)**

[![Check](https://github.com/dsprogramming/server-driven-app-contracts/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/dsprogramming/server-driven-app-contracts/actions/workflows/check.yml)
[![Flow](https://img.shields.io/badge/flow-v2%20draft-blue)](docs/FLOW.md)
[![Answers](https://img.shields.io/badge/answers-v1%20draft-blue)](docs/ANSWERS.md)
[![JSON Schema](https://img.shields.io/badge/JSON%20Schema-2020--12-1575F9?logo=json&logoColor=white)](contract)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-5FA04E?logo=nodedotjs&logoColor=white)](#-check-it)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](#-check-it)
[![Platforms](https://img.shields.io/badge/platforms-iOS%20%C2%B7%20Android%20%C2%B7%20web%20%C2%B7%20desktop-7B5EA7)](#-who-uses-it)

</div>

<table>
<tr>
<th>What the server sends</th>
<th>What the app shows</th>
</tr>
<tr>
<td>

```json
{
  "id": "transport",
  "type": "single_choice",
  "required": true,
  "title": "Choose your transport",
  "text": "Select the option you expect to use for most deliveries.",
  "picture": "parcel",
  "params": {
    "label": "Transport",
    "options": [
      { "id": "bicycle", "title": "Bicycle", "icon": "bicycle" },
      { "id": "scooter", "title": "Scooter", "icon": "scooter" },
      { "id": "car", "title": "Car", "icon": "car" }
    ]
  }
}
```

</td>
<td>
<img src="docs/images/transport.png" width="240" alt="The transport step on an iPhone: the title, the text, and three options, with Car selected">
</td>
</tr>
</table>

## 📑 Contents

- [✨ At a glance](#-at-a-glance)
- [🔄 How it works](#-how-it-works)
- [📱 Who uses it](#-who-uses-it)
- [🧪 Examples](#-examples)
- [✅ Check it](#-check-it)
- [📁 Repository structure](#-repository-structure)
- [🔖 Versions](#-versions)
- [📚 Documentation](#-documentation)
- [📄 License](#-license)

## ✨ At a glance

- **A new question needs no new app.** An app knows five types of steps, not particular questions, so onboarding, a survey, or a form is content of a flow.
- **Conditions and an estimate are data.** A step appears only for the answers it names, and the summary calculates its result with exact decimals.
- **Old apps are safe.** An unknown optional step is skipped and reported, and an unknown required one asks the person to update the app.
- **Answers are sent once.** A retry repeats the same ID, so the server never stores the same plan twice.
- **Proof instead of agreement.** Every client and the server run the same examples, so nobody compares platforms by eye.

> [!NOTE]
> **This is not server-driven UI.**
> A flow never says where a button stands or which colour it has.
> It gives the questions, the texts, the order, the conditions, and what to calculate, and every app shows them in its own way.

> [!IMPORTANT]
> **Version 2 of the flow and version 1 of the answers are drafts.**
> The iOS app already reads and writes them, the other apps follow, and both become fixed with the first tag.

The example product is RouteReady, a short setup flow for couriers.
The built-in flow and most examples are about it; the contract is not.

## 🔄 How it works

```mermaid
sequenceDiagram
    participant S as Server
    participant A as App
    participant P as Person
    S->>A: Flow: steps, texts, conditions, estimate
    Note over A: Cannot use it?<br/>Built-in flow, or a request to update
    loop Every step on the path
        A->>P: A screen chosen by the type of the step
        P->>A: An answer
    end
    P->>A: Send plan
    A->>S: Answers, once, with a submission ID
    S-->>A: Accepted, or the step to correct
```

There is no server yet: until then an app uses its built-in flow and judges the plan on the device.

| Step type | What it does | Answer |
|---|---|---|
| `info` | Tells something | None |
| `single_choice` | Offers options, and one can be selected | One option |
| `multi_choice` | Offers options, and several can be selected | The selected options |
| `input` | Asks for a value, today a decimal number | The value |
| `summary` | Repeats the answers, shows an estimate, and sends the plan | None |

[docs/FLOW.md](docs/FLOW.md) has every field and rule.

## 📱 Who uses it

| Client | Built with | Flow |
|---|---|---|
| [iOS](https://github.com/dsprogramming/swiftui-uikit-server-driven-onboarding-claude-code) | SwiftUI, UIKit | Version 2, not released yet |
| [Android](https://github.com/dsprogramming/kotlin-compose-server-driven-onboarding-maestro) | Kotlin, Jetpack Compose | Version 1, moves to version 2 later |
| [Web](https://github.com/dsprogramming/typescript-server-driven-onboarding-playwright) | TypeScript, Playwright | Version 1, moves to version 2 later |
| macOS and the backend | | Planned |

Version 1 lived inside the apps; this repository starts with version 2.
The mobile apps are also tested together by [one Appium suite in six languages](https://github.com/dsprogramming/appium-mobile-multiplatform-e2e).

## 🧪 Examples

An app copies `examples/` and `contract/built-in-flow.json` into its own repository, so its tests run without a network, and it records the commit or tag it copied.

| Folder | Examples | The test of an app |
|---|---|---|
| [`examples/flows`](examples/flows) | 62 | Reads `document` and gets `read`: the steps and the skipped steps, or the error |
| [`examples/plans`](examples/plans) | 24 | Walks the flow with `answers`, gets `path`, and writes exactly `document` |
| [`examples/submissions`](examples/submissions) | 29 | For the server only: judges `document` and gets `verdict` |

`flow` in an example is the name of a file in `examples/flows`, and `why` says what the example proves.
`publishable` tells whether a server that knows this version of the vocabulary may send the flow.

## ✅ Check it

It needs Node.js 22 or newer, and nothing to install.

```bash
node reference/check.mjs
```

It proves that the schemas, the reference program, the examples, and the counts on this page agree, and it runs for every pull request and every push to `main`.

## 📁 Repository structure

| Path | Contents |
|---|---|
| [`contract/`](contract) | The contract for programs |
| ├ [`flow.v2.schema.json`](contract/flow.v2.schema.json) | JSON Schema of a flow: what a server may send |
| ├ [`answers.v1.schema.json`](contract/answers.v1.schema.json) | JSON Schema of the answers: what an app may send |
| ├ [`vocabulary.json`](contract/vocabulary.json) | Every step type, input format, icon, picture, and error code |
| └ [`built-in-flow.json`](contract/built-in-flow.json) | The flow built into every app, used when no other one can be read |
| [`docs/`](docs) | The contract in words |
| [`examples/`](examples) | Documents with the expected result |
| [`reference/`](reference) | The rules as a small program without packages, which settles questions the words leave open, and the check |

## 🔖 Versions

- **The version of a document** changes only when an old reader could misread it.
- **The tag of this repository** changes with every release: a new optional field, step type, or example is a minor release, and a new version of a document is a major one.
- A new question needs no release here: it is content of a flow, made of the known types.
- A new step type is finished when its parameters, its answer, and its examples are all here.

## 📚 Documentation

| Document | What it answers |
|---|---|
| [docs/FLOW.md](docs/FLOW.md) | What does a flow contain, how does an app read it, and what does it do with a step it does not know? |
| [docs/ANSWERS.md](docs/ANSWERS.md) | What does an app send, when, and how does a server judge it? |
| [Mobile Team Handbook](https://github.com/dsprogramming/mobile-team-handbook) | Why is one specification shared by every client, and how is it kept? |

## 📄 License

No license has been chosen yet, so all rights are reserved by default.
