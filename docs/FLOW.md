# The flow

A flow is the list of steps a person goes through, sent by a server or built into the app.
The server decides what is asked, in which words, in which order, and under which condition.
The app knows only a few kinds of steps and how each of them looks, so a new question needs no new app.

[`contract/flow.v2.schema.json`](../contract/flow.v2.schema.json) is the exact shape, and [`contract/built-in-flow.json`](../contract/built-in-flow.json) is a complete flow.

```json
{
  "version": 2,
  "revision": "2027-01-10.3",
  "language": "en",
  "steps": [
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
          { "id": "car", "title": "Car", "icon": "car" }
        ]
      }
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `version` | The shape of the document |
| `revision` | The content; the answers repeat it, so everybody knows which flow a person saw |
| `language` | The language of every text in the document |
| `id` | The name of the step; answers and other steps refer to it, and it is unique in the flow |
| `type` | The kind of step, which decides the screen and the answer |
| `required` | What an app does when it cannot show the step: `true` stops the flow, `false` skips the step |
| `title`, `text` | What the screen says; `text` can be absent |
| `picture` | The name of a picture; it can be absent |
| `params` | The settings of the step; their shape belongs to the type |
| `when` | The [condition](#conditions) for showing the step; without it, everybody sees the step |

`required` is about the app, not about the person: there is no way yet to let a person skip a question.

## Step types

| Type | What it does | Answer |
|---|---|---|
| `info` | Tells something, with optional `points` and the text of the `button` | None |
| `single_choice` | Offers `options`, and one of them can be selected | One option |
| `multi_choice` | Offers `options`, and at least `minimumSelected` of them have to be selected | The selected options |
| `input` | Asks to type a value of the given `format` | The value |
| `summary` | Repeats the answers, shows an estimate, and sends the plan | None |

The three types in the middle are the only screens that ask something, and they do not know what they ask about.
Each has a `label`, its short name for the summary, such as "Transport".

To ask for a confirmation of everything, set `minimumSelected` to the number of options; with `0`, the person may select none.

`format` of an input decides the keyboard and the check.
The only one today is `decimal`: a number from `minimum` to `maximum`, with at most `decimals` digits after the point.

### Conditions

`when` is a list.
Every line of it has to be true, and a line is true when the person chose one of the named options.
This one means "a car or a scooter, and the city center":

```json
[
  { "step": "transport", "isOneOf": ["car", "scooter"] },
  { "step": "area", "isOneOf": ["city_center"] }
]
```

There is no "or" between two different steps and nothing nested.
Another kind of condition can be added later in another shape: an app that does not know it treats the step as malformed instead of guessing.

### A question that depends on a choice

There is no special rule for it: write one step for every variant, each with its own `when`.
The built-in flow does so for the equipment, which is different for a bicycle, a scooter, and a car:

```json
{
  "id": "equipment-car",
  "type": "multi_choice",
  "required": true,
  "when": [{ "step": "transport", "isOneOf": ["car"] }],
  "title": "Check your equipment",
  "text": "Confirm the essentials for your car setup.",
  "params": {
    "label": "Equipment",
    "options": [
      { "id": "phone_mount", "title": "Secure phone mount", "icon": "phone" },
      { "id": "vehicle_documents", "title": "Vehicle documents", "icon": "document" }
    ],
    "minimumSelected": 2,
    "changeButton": "Change transport"
  }
}
```

- Every variant can have its own texts, options, and picture.
- With `changeButton`, the screen has a second button that leads back to the choice in the first line of `when`.
- An option without a variant is not an error: a new transport without its own equipment step is simply not asked about equipment.

### The summary

The app shows one row for every answered step on the path: its `label`, its icon, and the answer.
The answer to a choice of one is the title and the icon of the option, the answer to a choice of several is a count such as "4 of 4", and the answer to an input is the number with its `unit`.

`estimate` describes a multiplication, so the app does not have to know what is estimated:

```json
{
  "caption": "Estimated weekly capacity",
  "unit": { "one": "stop", "other": "stops" },
  "base": "2.4",
  "factors": [
    { "step": "availability" },
    { "step": "transport", "by": { "bicycle": "0.85", "car": "1.15" } }
  ]
}
```

- An input is a factor itself, and a choice of one has a multiplier for every option in `by`; a choice of several cannot be a factor.
- A choice that is not on the path leaves the estimate as it is.
- The product is exact, and its fraction is dropped once, at the end.
- [`exact-decimals.json`](../examples/plans/exact-decimals.json) shows a plan where binary fractions can lose a stop.
- Without `estimate`, the summary shows only the answers.

`completion` holds the texts of the last screen, which replaces the flow after the plan is accepted.
It repeats the answers and the estimate, so it needs no other content.

## Rules

1. There is one summary, it is last, and it has no condition.
2. Every other step can be in any order, be absent, or repeat a type under another ID.
3. A step comes after every step it refers to, in `when` or in `factors`.
4. `when` names choices of one, and only options they offer.
5. An input used in the estimate has no condition.
6. The IDs of the options of a step are unique.
7. A quantity is text, such as `"0.85"`, because many languages read a JSON number as a binary fraction.

## Pictures

`picture` and `icon` are names from [`contract/vocabulary.json`](../contract/vocabulary.json), and the app has the artwork.
The name of a picture means a whole theme: the app chooses the version for a phone and for a wide window, decides where it goes, and leaves it out when there is no room.

| Picture | Shows |
|---|---|
| `welcome` | A parcel on its way |
| `parcel` | A parcel, with the icons of the selected options beside it |
| `town` | A town |
| `clock` | A clock |
| `ready` | Everything is ready |

**A picture never stops a step, not even a required one.**
When it is absent, unknown, or not even a name, the step works as usual: a phone shows no picture, a wide window shows a general one, and an option gets the default icon.
The app writes an unknown name to its log, and the check before publishing rejects it, because it is usually a typo.

A picture from the server can be added later as an optional `pictureUrl`, with `picture` as the fallback; older apps would ignore it, so the version would not change.

## Languages

- **One document has one language.** The app names the language it wants in the request, in `Accept-Language`, and does not receive the others.
- **When any text of the flow lacks a translation**, the server sends the whole flow in its default language, so a screen never mixes two.
- **IDs are never translated**, so the answers are the same in every language.
- **All languages share one `revision`**, and a changed translation changes it too.
- The texts are plain: no HTML, no Markdown, and no placeholders.

For now every flow is in English.
A language with more plural forms than `one` and `other` needs new optional fields in `unit`.

## What stays in the app

- **How a kind of step looks:** layout, colours, fonts, sizes, and how it adapts to a large text or a small window.
- **The artwork** of the pictures and icons.
- **Texts that no flow is needed for:** Continue, Send plan, Try again, Start over, the messages about a wrong number or a lost connection, and the request to update.
- **The built-in flow**, for the time when no other one can be read.

A new kind of step, such as a camera or a map, and a new `format` need a new version of the app; `required` says what an older app does with it.

## How an app reads a flow

A server sends exactly what the schema allows; an app is more tolerant, because the server can be newer than the app.

| What the app finds | What it does |
|---|---|
| A field it does not know | Ignores it |
| A picture or an icon it does not have | Goes on without it, as [Pictures](#pictures) says |
| A step of an unknown type, or an input of an unknown format | `unsupported`: skips it when `required` is `false`, otherwise stops |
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

The app also says in the request which contract version, step types, and formats it knows, so a server can avoid sending a required step that the app cannot show.

## Moving through the flow

- **The path** is the steps this person goes through; it is worked out again after every answer.
- A condition looks only at answers of steps on the path.
- **Back** follows the path, and every answer is kept.
- **Changing an answer** clears nothing: the path changes, and an answer to a step that left it is not shown, not sent, and not used in the estimate.
- When that step returns to the path, its answer is there again.
