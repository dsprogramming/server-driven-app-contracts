# The answers

An app sends every answer once, after the person presses Send plan on the summary.
Until then the answers stay in the app.
[`contract/answers.v1.schema.json`](../contract/answers.v1.schema.json) is the exact shape of the document.

```json
{
  "version": 1,
  "submissionId": "8f6c1c0e-5a0b-4a53-9b1e-0d3a3c0f7b11",
  "flow": { "version": 2, "revision": "2027-01-10.3", "language": "en" },
  "client": { "platform": "ios", "appVersion": "0.1.0" },
  "answers": [
    { "step": "transport", "type": "single_choice", "value": { "option": "bicycle" } },
    { "step": "availability", "type": "input", "value": { "decimal": "20" } }
  ],
  "skipped": [{ "step": "pickup", "reason": "unsupported" }],
  "shown": { "estimate": 48 }
}
```

The example is shortened; [`examples/plans`](../examples/plans) has complete ones.

| Field | Meaning |
|---|---|
| `submissionId` | A lowercase UUID that belongs to this set of answers |
| `flow` | The flow the person saw, and the language they read it in |
| `client` | The platform and the version of the app, and nothing about the person or the device |
| `answers` | One entry for every step on the path that asks something, in the order of the path |
| `skipped` | The steps the app could not show, with the reason; empty when there are none |
| `shown` | The estimate the person saw; empty when the flow has none |

A step left out by its condition is not in `skipped`, because the server can work that out.
The answers hold IDs and never the texts on the screen: `revision` and `language` tell what those were.

## Values

| Type | Value | Rule |
|---|---|---|
| `single_choice` | `{ "option": "bicycle" }` | One of the offered options |
| `multi_choice` | `{ "options": ["phone_mount"] }` | The selected options, in the order of the flow; the list can be empty when none is needed |
| `input` | `{ "decimal": "7.5" }`, where the name is the `format` | Text with a point, written in the shortest way: not `7.50`, `07.5`, or `7,5` |

The same answers give the same document in every app, down to the order of the options.

## Sending

- The app makes `submissionId` at the first press of Send plan and keeps it for every retry of the same answers.
- After an answer changes, the next press makes a new one.
- The server stores the result of each `submissionId`, and a repeated document gets the same result instead of a second plan.
- The same `submissionId` with other answers is a mistake of the app, and the server refuses it.

## How a server judges it

The server walks the same flow with the same answers, and calculates the estimate itself.
A different number in `shown` does not reject the plan, but it is worth a look, because an app and the server disagree.

| Error | Meaning | What the app does |
|---|---|---|
| `malformed` | The document does not match the schema; unknown fields are not allowed here | Keeps the answers and shows that the plan could not be sent |
| `flow_out_of_date` | The plan was made with another revision | Loads the current flow, keeps the answers that still fit, and opens the first step without one |
| `rejected` | One answer is wrong: the server names the step and a code | Opens that step with a message |

| Code | Meaning |
|---|---|
| `missing` | A step on the path has no answer and was not reported as skipped |
| `not_expected` | The step is not in the flow, not on the path, reported as skipped, or answered twice |
| `wrong_type` | The type is not the type of the step |
| `wrong_order` | The answers do not follow the path, or the selected options do not follow the flow |
| `not_an_option` | The option was not offered |
| `too_few` | Fewer options are selected than the step needs |
| `too_precise` | The number has more digits after the point than the step allows |
| `out_of_range` | The number is outside the limits of the step |
| `skipped_required` | A required step, or one the estimate needs, was reported as skipped |

Which address the app calls and which HTTP status carries each error are decided together with the backend.
