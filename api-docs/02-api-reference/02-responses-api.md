---
title: Responses API
description: Reference for POST /responses — the unified, recommended OpenAI text API with built-in tools, state, and reasoning controls.
---

# Responses API — `POST /responses`

The **unified, recommended** text-generation endpoint. It supersets Chat Completions: plain chat, tool use, built-in tools (web search, file search, code interpreter), reasoning models, and optional server-side state — all in one shape.

```
POST https://api.openai.com/v1/responses
```

## Parameters

| Param | Type | Notes |
|-------|------|-------|
| `model` | string | **Required.** e.g. `gpt-4o-mini`, `gpt-5`, `o3` |
| `input` | string \| array | **Required.** Plain string, or typed items (messages, images, file refs, tool outputs) |
| `instructions` | string | System-level guidance (like a system prompt) |
| `tools` | array | Built-in (`web_search`, `file_search`, `code_interpreter`) and/or your functions |
| `tool_choice` | string/object | `auto`, `none`, `required`, or a specific tool |
| `max_output_tokens` | int | Cap output tokens (cost control) |
| `temperature` / `top_p` | number | Sampling (chat models) |
| `reasoning` | object | e.g. `{"effort":"medium"}` for reasoning models |
| `text` | object | Output format incl. structured outputs (`text.format`) |
| `previous_response_id` | string | Continue a prior response (server-side state) |
| `store` | bool | Whether to persist the response for later retrieval |
| `stream` | bool | Stream typed SSE events |
| `metadata` | object | Arbitrary key/values |

## Response schema

```json
{
  "id": "resp_...",
  "object": "response",
  "status": "completed",
  "model": "gpt-4o-mini-2024-07-18",
  "output": [
    {
      "type": "message",
      "role": "assistant",
      "content": [{"type": "output_text", "text": "Hello!"}]
    }
  ],
  "output_text": "Hello!",
  "usage": {
    "input_tokens": 10,
    "output_tokens": 3,
    "total_tokens": 13
  }
}
```

`output` is an ordered array of typed items (messages, tool calls, reasoning summaries). `output_text` is a convenience that concatenates the text — use it for simple cases. `status`: `completed`, `incomplete`, `failed`, `in_progress`.

## Basic example

### Python

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

r = client.responses.create(
    model="gpt-4o-mini",
    instructions="You are concise.",
    input="What is the Responses API?",
    max_output_tokens=80,
)
print(r.output_text)
```

### curl

```bash
curl https://api.openai.com/v1/responses \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-4o-mini",
    "instructions": "You are concise.",
    "input": "What is the Responses API?",
    "max_output_tokens": 80
  }'
```

### Node

```javascript
import OpenAI from "openai";
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const r = await client.responses.create({
  model: "gpt-4o-mini",
  instructions: "You are concise.",
  input: "What is the Responses API?",
  max_output_tokens: 80,
});
console.log(r.output_text);
```

## Typed input items

```python
r = client.responses.create(
    model="gpt-4o-mini",
    input=[
        {"role": "user", "content": "Summarize this image."},
        {"role": "user", "content": [
            {"type": "input_image", "image_url": "https://example.com/x.jpg"}
        ]},
    ],
    max_output_tokens=120,
)
print(r.output_text)
```

## Built-in tools

### Web search

```python
r = client.responses.create(
    model="gpt-4o-mini",
    input="What happened in tech news today? Cite sources.",
    tools=[{"type": "web_search"}],
    max_output_tokens=300,
)
print(r.output_text)
```

### File search (managed RAG)

Point at a vector store (see `09-vector-stores.md`).

```python
r = client.responses.create(
    model="gpt-4o-mini",
    input="What does our refund policy say?",
    tools=[{
        "type": "file_search",
        "vector_store_ids": [os.environ["VECTOR_STORE_ID"]],
    }],
    max_output_tokens=300,
)
print(r.output_text)
```

### Code interpreter

```python
r = client.responses.create(
    model="gpt-4o-mini",
    input="Compute the standard deviation of [2,4,4,4,5,5,7,9].",
    tools=[{"type": "code_interpreter", "container": {"type": "auto"}}],
    max_output_tokens=200,
)
print(r.output_text)
```

> Verification needed: exact built-in tool config shapes evolve; confirm at https://platform.openai.com/docs/api-reference/responses

## Conversation state

```python
first = client.responses.create(
    model="gpt-4o-mini", input="My name is Sam.", store=True,
    max_output_tokens=40,
)
second = client.responses.create(
    model="gpt-4o-mini",
    input="What's my name?",
    previous_response_id=first.id,
    max_output_tokens=20,
)
print(second.output_text)  # knows "Sam"
```

## Structured outputs

```python
r = client.responses.create(
    model="gpt-4o-mini",
    input="Extract name and age: Maria, 28.",
    text={
        "format": {
            "type": "json_schema",
            "name": "person",
            "strict": True,
            "schema": {
                "type": "object",
                "properties": {"name": {"type": "string"},
                               "age": {"type": "integer"}},
                "required": ["name", "age"],
                "additionalProperties": False,
            },
        }
    },
    max_output_tokens=60,
)
print(r.output_text)
```

## Reasoning models

```python
r = client.responses.create(
    model="o4-mini",
    input="If a train travels 60km in 45min, what's its speed in km/h?",
    reasoning={"effort": "medium"},
    max_output_tokens=300,  # leave room for reasoning tokens
)
print(r.output_text)
print(r.usage)
```

## Streaming

```python
with client.responses.stream(
    model="gpt-4o-mini", input="Write a haiku.", max_output_tokens=60
) as stream:
    for event in stream:
        if event.type == "response.output_text.delta":
            print(event.delta, end="", flush=True)
    print()
    final = stream.get_final_response()
print(final.usage)
```

## Cost tips

- Always set `max_output_tokens` (and budget extra for reasoning tokens on `o*`).
- Built-in tools (web/file search, code interpreter) add cost — enable only when needed.
- `store=True` persists data; disable if not needed.

> Official reference: https://platform.openai.com/docs/api-reference/responses
