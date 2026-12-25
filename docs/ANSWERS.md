# The answers

An app sends every answer once, after the person presses Send plan on the last screen.
Until then the answers stay on the device.
[`schemas/answers.v1.schema.json`](../schemas/answers.v1.schema.json) is the exact shape of the document.

```json
{
  "version": 1,
  "submissionId": "8f6c1c0e-5a0b-4a53-9b1e-0d3a3c0f7b11",
  "flow": { "version": 2, "revision": "2027-01-10.3" },
  "client": { "platform": "ios", "appVersion": "0.1.0" },
  "answers": [
    { "step": "transport", "type": "transport_mode", "value": { "option": "bicycle" } },
    { "step": "availability", "type": "weekly_hours", "value": { "hours": "20" } }
  ],
  "skipped": [{ "step": "pickup", "reason": "unsupported" }],
  "shown": { "weeklyStops": 48 }
}
```

The example is shortened; [`examples/plans`](../examples/plans) has complete ones.

| Field | Meaning |
|---|---|
| `submissionId` | A lowercase UUID that belongs to this set of answers |
| `flow` | The flow the person saw |
| `client` | The platform and the version of the app, and nothing about the person or the device |
| `answers` | One entry for every step on the path that asks something, in the order of the path |
| `skipped` | The steps the app could not show, with the reason; empty when there are none |
| `shown` | The estimate the person saw |

A step left out by its condition is not in `skipped`, because the server can work that out.

## Values

| Type | Value | Rule |
|---|---|---|
| `transport_mode`, `service_area` | `{ "option": "bicycle" }` | One of the offered options |
| `equipment_readiness` | `{ "items": ["phone_mount"] }` | Every item of the chosen transport, in the order of the flow |
| `weekly_hours` | `{ "hours": "7.5" }` | Text with a point, written in the shortest way: not `7.50`, `07.5`, or `7,5` |

The same answers give the same document in every app, down to the order of the items.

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
| `wrong_order` | The answers do not follow the path |
| `not_an_option` | The option was not offered |
| `items_mismatch` | The items are not the ones the chosen transport needs, in the order of the flow |
| `out_of_range` | The hours are outside the limits of the step |
| `skipped_required` | A required step was reported as skipped |

Which address the app calls and which HTTP status carries each error are decided together with the backend.
