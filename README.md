<div align="center">

# 🧩 Server-Driven App Contracts

### One contract for all platforms

The server decides what an app asks, in which order, and under which conditions.<br/>
The app owns its screens and design; the server owns the questions, the texts, and the logic between them.<br/>
JSON Schemas, a small reference program, and shared examples that every client and the server test themselves against.

**[The whole product](#-the-whole-product)** ·
**[The flow](docs/FLOW.md)** ·
**[The answers](docs/ANSWERS.md)** ·
**[Examples](#-examples)** ·
**[Check it](#-check-it)** ·
**[Roadmap](docs/ROADMAP.md)**

[![Check](https://github.com/dsprogramming/server-driven-app-contracts/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/dsprogramming/server-driven-app-contracts/actions/workflows/check.yml)
[![Flow](https://img.shields.io/badge/flow-v2-blue)](docs/FLOW.md)
[![Answers](https://img.shields.io/badge/answers-v1-blue)](docs/ANSWERS.md)
[![JSON Schema](https://img.shields.io/badge/JSON%20Schema-2020--12-1575F9?logo=json&logoColor=white)](contract)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-5FA04E?logo=nodedotjs&logoColor=white)](#-check-it)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](#-check-it)
[![Platforms](https://img.shields.io/badge/platforms-iOS%20%C2%B7%20Android%20%C2%B7%20web%20%C2%B7%20desktop-7B5EA7)](#-the-whole-product)

</div>

| [iOS: SwiftUI and UIKit](https://github.com/dsprogramming/swiftui-uikit-server-driven-onboarding-claude-code) | [Android: Jetpack Compose](https://github.com/dsprogramming/kotlin-compose-server-driven-onboarding-maestro) | [Web: TypeScript](https://github.com/dsprogramming/typescript-server-driven-onboarding-playwright) |
|:---:|:---:|:---:|
| <img src="docs/images/transport.png" width="240" alt="The transport step on an iPhone, with Car selected"> | <img src="docs/images/transport-android.png" width="240" alt="The transport step on an Android phone, with Bicycle selected"> | <img src="docs/images/transport-web.png" width="240" alt="The transport step in a browser, with Scooter selected"> |
| **[macOS: AppKit and C++](https://github.com/dsprogramming/macos-cpp-appkit-server-driven-onboarding)** | **Linux** | **Windows** |
| <img src="docs/images/window-macos.svg" width="240" alt="A drawing of a macOS window: in progress"> | <img src="docs/images/window-linux.svg" width="240" alt="A drawing of a Linux window: planned"> | <img src="docs/images/window-windows.svg" width="240" alt="A drawing of a Windows window: planned"> |

## 🌍 The whole product

One product is built natively on every platform, and this contract is what the apps share.

<!-- product-map:start, written by product/map.mjs of server-driven-app-contracts -->
```mermaid
flowchart LR
    contract[Contract]
    contract --> ios[iOS]
    contract -.-> android[Android]
    contract -.-> web[Web]
    contract -.-> macos[macOS]
    contract -.-> windows[Windows]
    contract -.-> linux[Linux]
    contract -.-> server[Server]
    suite[Appium suite]
    ios --> suite
    android --> suite
    web --> suite
```

A solid arrow works today; a dotted one is still to come.

| Platform | Built with | Its own tests | Release | Flow | Tested by Appium | Status |
|---|---|---|---|---|---|---|
| [iOS](https://github.com/dsprogramming/swiftui-uikit-server-driven-onboarding-claude-code) | Swift, SwiftUI and UIKit | Swift Testing, XCUITest | [`v0.1.0`](https://github.com/dsprogramming/swiftui-uikit-server-driven-onboarding-claude-code/releases/tag/v0.1.0) | Version 2 | `v0.0.3` | ✅ Ready |
| [Android](https://github.com/dsprogramming/kotlin-compose-server-driven-onboarding-maestro) | Kotlin, Jetpack Compose | JVM, Compose, Maestro | [`v0.0.3`](https://github.com/dsprogramming/kotlin-compose-server-driven-onboarding-maestro/releases/tag/v0.0.3) | Version 1 | `v0.0.3` | ✅ Ready |
| [Web](https://github.com/dsprogramming/typescript-server-driven-onboarding-playwright) | TypeScript | Vitest, Playwright | [`v0.1.0`](https://github.com/dsprogramming/typescript-server-driven-onboarding-playwright/releases/tag/v0.1.0) | Version 1 | `v0.1.0` | ✅ Ready |
| [macOS](https://github.com/dsprogramming/macos-cpp-appkit-server-driven-onboarding) | C++23 core, AppKit in Objective-C++ | Core tests on macOS and Linux | — | Version 2 | — | 🚧 In progress |
| Windows | The same C++ core | — | — | Version 2 | — | 📋 Planned |
| Linux | The same C++ core | — | — | Version 2 | — | 📋 Planned |
| Server | — | — | — | Version 2 | — | 📋 Planned |

| Shared by all of them | What it gives |
|---|---|
| [Contract](https://github.com/dsprogramming/server-driven-app-contracts), this repository | What a server may ask and what an app may answer; the latest tag is `v0.1.0` |
| [Appium suite](https://github.com/dsprogramming/appium-multiplatform-e2e) | Tests the iOS, Android and web apps with the same 16 scenarios, written in Java, Kotlin, Python, TypeScript, Ruby and C# |
| [Mobile Team Handbook](https://github.com/dsprogramming/mobile-team-handbook) | The process, the documentation, and the scripts behind every repository |
<!-- product-map:end -->

Version 1 of the flow lived inside the apps; this repository starts with version 2, and Android and the web move to it later.
The list is [`product/product.json`](product/product.json), and [`product/map.mjs`](product/map.mjs) writes it here and into the other repositories.
Ordinary sentences are checked with [a prompt for a coding agent](product/outdated-text.md).

The behaviors and the design are still described in the iOS repository; [the roadmap](docs/ROADMAP.md) says how they move here, so that one release carries the contract and the documentation of the whole product.

## 📲 From the contract to a screen

The server sends a step, and every app draws it in its own way.
Here are two steps of the built-in flow on an iPhone; the longer texts are cut short in the JSON.

<table>
<tr>
<th colspan="2">What the app shows</th>
</tr>
<tr>
<td align="center" width="419">
<img src="docs/images/transport.png" width="260" alt="The transport step on an iPhone: the title, the text, and three options, with Car selected">
</td>
<td align="center" width="419">
<img src="docs/images/availability.png" width="260" alt="The availability step on an iPhone: the title, the text, and a field for hours per week with 20 typed in">
</td>
</tr>
<tr>
<th colspan="2">What the server sends</th>
</tr>
<tr>
<td valign="top">

```json
{
  "id": "transport",
  "type": "single_choice",
  "required": true,
  "title": "Choose your transport",
  "text": "Select the option…",
  "picture": "parcel",
  "params": {
    "label": "Transport",
    "options": [
      { "id": "bicycle",
        "title": "Bicycle",
        "icon": "bicycle" },
      { "id": "scooter",
        "title": "Scooter",
        "icon": "scooter" },
      { "id": "car",
        "title": "Car",
        "icon": "car" }
    ]
  }
}
```

</td>
<td valign="top">

```json
{
  "id": "availability",
  "type": "input",
  "required": true,
  "title":
    "Set your weekly availability",
  "text": "Use the time you expect…",
  "picture": "clock",
  "params": {
    "label": "Availability",
    "icon": "clock",
    "format": "decimal",
    "field": "Hours per week",
    "placeholder": "For example, 20",
    "unit": "hours / week",
    "minimum": "5",
    "maximum": "60",
    "decimals": 2
  }
}
```

</td>
</tr>
</table>

## 📑 Contents

- [🌍 The whole product](#-the-whole-product)
- [📲 From the contract to a screen](#-from-the-contract-to-a-screen)
- [✨ At a glance](#-at-a-glance)
- [🔄 How it works](#-how-it-works)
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
> **The contract is an early release, `v0.1.0`.**
> Version 2 of the flow and version 1 of the answers are ready to build on, but a breaking change may still come before `v1.0.0`, as a new version of the document.
> The iOS app already reads and writes them, and the other apps follow.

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

## 🧪 Examples

An app copies `examples/` and `contract/built-in-flow.json` into its own repository, so its tests run without a network, and it records the commit or tag it copied.

| Folder | Examples | The test of an app |
|---|---|---|
| [`examples/flows`](examples/flows) | 62 | Reads `document` and gets `read`: the steps and the skipped steps, or the error |
| [`examples/plans`](examples/plans) | 24 | Walks the flow with `answers`, gets `path`, and writes exactly `document` |
| [`examples/submissions`](examples/submissions) | 29 | For the server only: judges `document` and gets `verdict` |

`flow` in an example is the name of a file in `examples/flows`, and `why` says what the example proves.
`publishable` tells whether a server that knows this version of the vocabulary may send the flow.

### Three levels of checks

The examples are the middle one of three levels, and no level replaces another.

| Level | What it proves | Where it runs |
|---|---|---|
| Schema | A document has the right shape | Here, for every example |
| Examples | A client understands the document as the contract says: the steps, the path, the estimate, and the errors | Here with the reference program, and in the tests of every client that reads this flow |
| Whole journey | A person gets through the screens of a real app | In each app's own UI tests, and in the [Appium suite](https://github.com/dsprogramming/appium-multiplatform-e2e) across platforms |

A flow can fit the schema and still be read wrongly, and an app that reads it correctly can still have a button that does nothing.

## ✅ Check it

It needs Node.js 22 or newer, and nothing to install.

```bash
node reference/check.mjs
node product/map.mjs --check
```

The first command proves that the schemas, the reference program, the examples, and the counts on this page agree.
The second one proves that the map of the product on this page matches its list.
Both run for every pull request and every push to `main`.

## 📁 Repository structure

| Path | Contents |
|---|---|
| [`contract/`](contract) | The contract for programs |
| ├ [`flow.v2.schema.json`](contract/flow.v2.schema.json) | JSON Schema of a flow: what a server may send |
| ├ [`answers.v1.schema.json`](contract/answers.v1.schema.json) | JSON Schema of the answers: what an app may send |
| ├ [`vocabulary.json`](contract/vocabulary.json) | Every step type, input format, icon, picture, and error code |
| └ [`built-in-flow.json`](contract/built-in-flow.json) | The flow built into every app, used when no other one can be read |
| [`docs/`](docs) | The contract in words, and the roadmap |
| [`examples/`](examples) | Documents with the expected result |
| [`product/`](product) | Every repository of the product, the script that shows them in each README, and the prompt that finds outdated sentences |
| [`reference/`](reference) | The rules as a small program without packages, which settles questions the words leave open, and the check |

## 🔖 Versions

Four versions are easy to confuse, and each one changes on its own:

| Version | Now | When it changes |
|---|---|---|
| Format of a flow | 2 | An old app could misread a new flow |
| Format of the answers | 1 | An old server could misread new answers |
| Release of this contract | The tag in [the whole product](#-the-whole-product) | Anything in the contract or its examples is released |
| Release of an app | Its own tag, in the same place | The app is released, with the same formats or with new ones |

- **In the tag of this repository,** a new optional field, step type, or example is a minor release, and a new version of a document is a major one.
- **Before `v1.0.0`,** a new version of a document is a minor release too; `v1.0.0` comes when every app and a server work with the contract.
- A new question needs no release here: it is content of a flow, made of the known types.
- A new step type is finished when its parameters, its answer, and its examples are all here.

## 📚 Documentation

| Document | What it answers |
|---|---|
| [docs/FLOW.md](docs/FLOW.md) | What does a flow contain, how does an app read it, and what does it do with a step it does not know? |
| [docs/ANSWERS.md](docs/ANSWERS.md) | What does an app send, when, and how does a server judge it? |
| [docs/ROADMAP.md](docs/ROADMAP.md) | What comes next for the shared documentation, the platforms, and `v1.0.0`? |
| [Mobile Team Handbook](https://github.com/dsprogramming/mobile-team-handbook) | Why is one specification shared by every client, and how is it kept? |

## 📄 License

No license has been chosen yet, so all rights are reserved by default.
