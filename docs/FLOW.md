# The flow

A flow is the list of steps a person goes through, sent by a server or built into the app.
[`schemas/flow.v2.schema.json`](../schemas/flow.v2.schema.json) is its exact shape, and [`bundle/flow.json`](../bundle/flow.json) is a complete one.

```json
{
  "version": 2,
  "revision": "2027-01-10.3",
  "steps": [
    { "id": "welcome", "type": "welcome", "required": true },
    {
      "id": "transport",
      "type": "transport_mode",
      "required": true,
      "params": { "options": ["bicycle", "scooter", "car"] }
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `version` | The shape of the document |
| `revision` | The content; the answers repeat it, so everybody knows which flow a person saw |
| `id` | The name of the step; answers and other steps refer to it, and it is unique in the flow |
| `type` | What the step asks, and which screen shows it |
| `required` | What an app does when it cannot show the step: `true` stops the flow, `false` skips the step |
| `params` | The settings of the step; their shape belongs to the type |
| `when` | The step is shown only if an earlier choice has this answer: `{ "step": "transport", "is": "car" }` |

The separate `config.json` of version 1 is gone: its limits, lists, and multipliers are now the parameters of the steps that use them.

## Step types

| Type | Parameters | Answer |
|---|---|---|
| `welcome` | None | None |
| `transport_mode` | `options` | One option |
| `equipment_readiness` | `transportFrom`, and `items` for every offered transport | Every item of the chosen transport |
| `service_area` | `options` | One option |
| `weekly_hours` | `minimum` and `maximum`, not over 168 | A number of hours within them |
| `capacity_summary` | `transportFrom`, `hoursFrom`, `baseStopsPerHour`, `transportMultipliers`, and for an area `areaFrom` with `areaMultipliers` | None |

A field that ends in `From` names the step whose answer this one needs.
A quantity is text, such as `"0.85"`, because many languages read a JSON number as a binary fraction.

## Rules

1. Welcome is first and the summary is last, there is one of each, and neither has a condition.
2. The other steps can be in any order, be absent, or repeat a type under another ID.
3. A step comes after every step it refers to, in `when` or in a `From` field.
4. A step whose `From` field names a conditional step has the same condition.
5. `when` names a choice and one of the options it offers.

## How an app reads a flow

A server sends exactly what the schema allows; an app is more tolerant, because the server can be newer than the app.

| What the app finds | What it does |
|---|---|
| A field it does not know | Ignores it |
| An option it does not know | Ignores the option; if none is left, the step counts as unknown |
| An equipment item it does not know | Treats the step as unknown, because the person has to confirm every item |
| A step of an unknown type | `unsupported`: skips it when `required` is `false`, otherwise stops |
| A step that breaks a rule or has wrong parameters | `malformed`: the same |
| A step that refers to a skipped one | `dependency_skipped`: the same |
| A step without `required` | Treats it as required |

Skipped steps are reported with the answers.
A malformed step without an ID is left out, but it cannot be reported by name.

When the app cannot use the flow, it stops at the first reason:

| Error | What the person sees |
|---|---|
| `update_required` | A request to update the app, because a required step cannot be shown |
| `unsupported_version`, `malformed`, `duplicate_id`, `invalid_structure` | The built-in flow |

## Moving through the flow

- **The path** is the steps this person goes through; it is worked out again after every answer.
- A condition looks only at answers of steps on the path.
- **Back** follows the path, and every answer is kept.
- **Changing an answer** clears the answers of the steps that name it in a `From` field; giving the same answer again clears nothing.
- An answer to a step that left the path is kept in the app, but it is not sent and not used in the estimate.

## The estimate

```text
hours × baseStopsPerHour × transport multiplier × area multiplier
```

The product is exact, and its fraction is dropped once, at the end.
Without `areaFrom` there is no area multiplier.
[`exact-decimals.json`](../examples/plans/exact-decimals.json) shows a plan where binary fractions can lose a stop.
