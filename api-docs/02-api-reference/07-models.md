---
title: Models API
description: Reference for GET /models and GET /models/{id} — list and inspect available models.
---

# Models API

| Endpoint | Purpose |
|----------|---------|
| `GET /models` | List models available to your account |
| `GET /models/{model}` | Retrieve metadata for one model |
| `DELETE /models/{model}` | Delete a fine-tuned model you own |

## List models

### curl

```bash
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

### Python

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

for m in client.models.list().data:
    print(m.id)
```

### Node

```javascript
import OpenAI from "openai";
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const list = await client.models.list();
for (const m of list.data) console.log(m.id);
```

## Response schema (list)

```json
{
  "object": "list",
  "data": [
    {"id": "gpt-4o-mini", "object": "model", "created": 1721000000, "owned_by": "system"},
    {"id": "text-embedding-3-small", "object": "model", "created": 1705000000, "owned_by": "system"}
  ]
}
```

## Retrieve one model

```bash
curl https://api.openai.com/v1/models/gpt-4o-mini \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

```python
m = client.models.retrieve("gpt-4o-mini")
print(m.id, m.owned_by)
```

## Delete a fine-tuned model

```python
client.models.delete("ft:gpt-4o-mini:my-org::abc123")
```

## Notes

- The list reflects models **your account** can access (tier/region dependent).
- Model ids may be aliases (e.g. `gpt-5-chat-latest`) or pinned snapshots (e.g. `gpt-4o-mini-2024-07-18`). Pin a snapshot in production for stability.
- This endpoint does **not** return prices or context windows — see `00-overview/04-models-overview.md` and the pricing page.

> Official reference: https://platform.openai.com/docs/api-reference/models
