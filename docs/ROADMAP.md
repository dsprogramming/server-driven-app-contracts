# Roadmap

What comes next for this contract and for the product around it.
This page is a plan and not a description of today; what works now is in [the whole product](../README.md#-the-whole-product).
A finished item leaves the list.

## The goal

This repository becomes the one place for everything that is the same on every platform.
Its releases carry the contract and the product documentation together.
An app names the release it implements and describes only what is particular to its own platform.

| What | Where it is today | Where it goes |
|---|---|---|
| The contract: the flow, the answers, the schemas, and the examples | Here | Stays here |
| The behaviors of the product, with their IDs | [iOS](https://github.com/dsprogramming/swiftui-uikit-server-driven-onboarding-claude-code/blob/main/docs/TESTING.md#2-behavior-coverage), and repeated by the other apps | Here |
| The texts that belong to the app and not to the flow, and the identifiers for tests | Each app | Here |
| The shared design: colours, text styles, artwork, components, and screens | [iOS](https://github.com/dsprogramming/swiftui-uikit-server-driven-onboarding-claude-code/tree/main/docs/design) | Here |
| Architecture, decisions, tests, and everything particular to a platform | Each app | Stays in each app |

## 1. Move the behaviors here

- [ ] One document has every shared behavior with its ID and its rule, and without the names of tests.
- [ ] The IDs stay as they are: a behavior that changes keeps its ID, and a retired ID is not used again.
- [ ] Every app links to this document, and its own table says only which tests prove each ID.
- [ ] A behavior of one platform, such as the menu bar on the Mac, stays in the repository of that app.
- [ ] A check in every app fails when a shared behavior has neither a test nor a reason why it does not apply.

## 2. Move the texts, the identifiers, and the design here

- [ ] The texts that belong to the app are in one list.
- [ ] The identifiers for tests are in one list, which the apps and the [Appium suite](https://github.com/dsprogramming/appium-multiplatform-e2e) use.
- [ ] The shared design is described without the code of one platform, and how to build it stays in each app.

## 3. Release the contract and the documentation together

- [ ] Every release has a page on GitHub that says what changed and what an app has to do about it.
- [ ] Every app records the release it implements, and [the whole product](../README.md#-the-whole-product) shows it.

Sections 1 to 3 come before Android and the web move to version 2 of the flow, so both take the contract and the documentation from one release.

## 4. Bring every platform to this contract

One platform after another moves to version 2 of the flow, and the others stay on their stable releases until then.

| # | Platform | Done when |
|---|---|---|
| 1 | macOS | The app has its first release, and its C++ core passes the shared examples |
| 2 | Server | It gives the flow, judges a plan as the shared examples say, and stores the plan once, even after a retry |
| 3 | Android and the web | Both read version 2 of the flow and pass the shared examples |
| 4 | Appium suite | The scenarios of version 2 pass in every language on iOS, Android, and the web, and then on macOS |
| 5 | Windows and Linux | Both apps use the C++ core of macOS and pass the shared examples |

## 5. Release `v1.0.0`

- [ ] Every app and a server work with the contract, as [Versions](../README.md#-versions) says.
