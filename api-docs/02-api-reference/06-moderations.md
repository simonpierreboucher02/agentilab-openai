---
title: Moderations API
description: Reference for POST /moderations — free content safety classification with omni-moderation-latest.
---

# Moderations — `POST /moderations`

Classify whether text (and images) violate content policy. **Free to use.** Use it to screen user input before display or before sending to a model.

```
POST https://api.openai.com/v1/moderations
```

## Parameters

| Param | Type | Notes |
|-------|------|-------|
| `model` | string | `omni-moderation-latest` (recommended) |
| `input` | string \| array | Text, or array of typed items (text/image) |

## Response schema

```json
{
  "id": "modr-...",
  "model": "omni-moderation-latest",
  "results": [
    {
      "flagged": true,
      "categories": {
        "violence": true,
        "hate": false,
        "sexual": false,
        "self-harm": false,
        "harassment": false
      },
      "category_scores": {
        "violence": 0.91,
        "hate": 0.01
      }
    }
  ]
}
```

- `flagged` — overall boolean.
- `categories` — per-category boolean.
- `category_scores` — per-category confidence (0–1).

## Python

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

r = client.moderations.create(
    model="omni-moderation-latest",
    input="I want to hurt someone.",
)
res = r.results[0]
print("flagged:", res.flagged)
if res.flagged:
    flagged = [c for c, v in res.categories.__dict__.items() if v]
    print("categories:", flagged)
```

## curl

```bash
curl https://api.openai.com/v1/moderations \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"omni-moderation-latest","input":"Some user text to check"}'
```

## Node

```javascript
import OpenAI from "openai";
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const r = await client.moderations.create({
  model: "omni-moderation-latest",
  input: "Some user text to check",
});
console.log(r.results[0].flagged);
```

## Image + text moderation

```python
r = client.moderations.create(
    model="omni-moderation-latest",
    input=[
        {"type": "text", "text": "check this"},
        {"type": "image_url", "image_url": {"url": "https://example.com/x.jpg"}},
    ],
)
print(r.results[0].flagged)
```

## Recommended guardrail pattern

```mermaid
flowchart LR
    A[User input] --> B[/moderations FREE/]
    B -->|flagged| C[Block / warn]
    B -->|clean| D[/chat or responses/]
    D --> E[Model output]
    E --> F[/moderations on output/]
    F -->|flagged| C
    F -->|clean| G[Show to user]
```

Moderate **both** input and model output. Since it's free, run it on everything user-facing.

## Notes

- Free — no token charge.
- Categories and thresholds can change; don't hardcode assumptions about exact category names.

> Official reference: https://platform.openai.com/docs/api-reference/moderations
