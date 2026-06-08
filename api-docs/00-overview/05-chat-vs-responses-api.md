---
title: Chat Completions vs Responses API
description: The two text-generation APIs, their differences, and when to use each.
---

# Chat Completions vs Responses API

OpenAI has two primary text-generation endpoints. Both are fully supported.

| | `/chat/completions` | `/responses` |
|---|---------------------|--------------|
| Status | Long-standing, ubiquitous | Newer, **recommended** going forward |
| Input | `messages: [{role, content}]` | `input` (string or typed items) + `instructions` |
| Output | `choices[0].message.content` | `output[]` + convenience `output_text` |
| Built-in tools | Your functions only | `web_search`, `file_search`, `code_interpreter`, plus your functions |
| State | Stateless (resend history) | Optional state via `previous_response_id` |
| Reasoning controls | Limited | `reasoning` object (effort, summaries) |
| Structured outputs | `response_format` | `text.format` / structured outputs |
| Streaming | SSE | SSE (richer typed events) |

## The Responses API is the modern recommendation

OpenAI positions the **Responses API** as the unified, forward-looking interface. It supersets Chat Completions: it handles plain chat, multi-step tool use, built-in tools (web/file search, code interpreter), and reasoning models with one consistent shape. New features tend to land here first.

```python
import os
from openai import OpenAI
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

# Responses API — note output_text convenience accessor
r = client.responses.create(
    model="gpt-4o-mini",
    input="Give me a one-line productivity tip.",
    max_output_tokens=50,
)
print(r.output_text)
```

```python
# Chat Completions — the classic shape
r = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Give me a one-line productivity tip."}],
    max_tokens=50,
)
print(r.choices[0].message.content)
```

## When to use which

**Use Chat Completions when:**
- You have existing code or examples built on `messages[]`.
- You depend on libraries/frameworks that expect the chat schema.
- You want the most widely-documented, portable shape (many providers mimic it).

**Use the Responses API when:**
- You're starting fresh.
- You want built-in tools (web search, file search / managed RAG, code interpreter).
- You want optional server-side conversation state (`previous_response_id`).
- You want first-class reasoning-model controls.

## Migration note

The conversation concepts map cleanly: a `system` message becomes `instructions`; `user`/`assistant` messages become `input` items. The SDKs expose both as `client.chat.completions.*` and `client.responses.*`.

## This documentation

We document **both** in depth:
- `02-api-reference/01-chat-completions.md` (FEATURED)
- `02-api-reference/02-responses-api.md`

> Official reference: https://platform.openai.com/docs/api-reference
