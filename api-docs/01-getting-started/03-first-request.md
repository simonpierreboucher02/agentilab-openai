---
title: Your First Request
description: Make your first OpenAI API call with the Python SDK, Node SDK, and curl.
---

# Your First Request

## Prerequisites

```bash
export OPENAI_API_KEY="sk-..."
```

## curl

```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-4o-mini",
    "messages": [
      {"role": "system", "content": "You are concise."},
      {"role": "user", "content": "Name three primary colors."}
    ],
    "max_tokens": 30
  }'
```

## Python SDK

```bash
pip install openai
```

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

resp = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[
        {"role": "system", "content": "You are concise."},
        {"role": "user", "content": "Name three primary colors."},
    ],
    max_tokens=30,
)

print(resp.choices[0].message.content)
print("Tokens:", resp.usage.total_tokens)
```

## Node SDK

```bash
npm install openai
```

```javascript
import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const resp = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    { role: "system", content: "You are concise." },
    { role: "user", content: "Name three primary colors." },
  ],
  max_tokens: 30,
});

console.log(resp.choices[0].message.content);
console.log("Tokens:", resp.usage.total_tokens);
```

## Responses API alternative

```python
r = client.responses.create(
    model="gpt-4o-mini",
    instructions="You are concise.",
    input="Name three primary colors.",
    max_output_tokens=30,
)
print(r.output_text)
```

## What you get back

```json
{
  "id": "chatcmpl-...",
  "model": "gpt-4o-mini-2024-07-18",
  "choices": [{
    "index": 0,
    "message": {"role": "assistant", "content": "Red, blue, and yellow."},
    "finish_reason": "stop"
  }],
  "usage": {"prompt_tokens": 22, "completion_tokens": 6, "total_tokens": 28}
}
```

## Cost reminder

The `max_tokens` cap above limits output (and cost). Always set it. `gpt-4o-mini` is the cheapest sensible default for experimentation.

## Next

- `04-environment-variables.md` — manage your key cleanly.
- `02-api-reference/01-chat-completions.md` — full parameter reference.
