---
title: Chat Completions API
description: Full reference for POST /chat/completions — parameters, tool calling, structured outputs, streaming, response schema, and runnable examples.
featured: true
---

# Chat Completions — `POST /chat/completions`

The classic, ubiquitous text-generation endpoint. Send a list of messages, get a model reply.

```
POST https://api.openai.com/v1/chat/completions
```

## Parameters

| Param | Type | Notes |
|-------|------|-------|
| `model` | string | **Required.** e.g. `gpt-4o-mini`, `gpt-4.1`, `gpt-5` |
| `messages` | array | **Required.** `{role, content}`; roles: `system`/`developer`, `user`, `assistant`, `tool` |
| `max_tokens` | int | Max output tokens (legacy name) |
| `max_completion_tokens` | int | Max output tokens — **required for reasoning models** (`o3`, `o4-mini`); supersedes `max_tokens` |
| `temperature` | number | 0–2, randomness (default 1). Lower = deterministic |
| `top_p` | number | Nucleus sampling alternative to temperature |
| `n` | int | Number of completions (cost multiplies) |
| `stop` | string/array | Stop sequences |
| `stream` | bool | Stream SSE chunks |
| `seed` | int | Best-effort reproducibility |
| `logprobs` / `top_logprobs` | bool / int | Return token log-probabilities |
| `tools` | array | Function/tool definitions |
| `tool_choice` | string/object | `auto`, `none`, `required`, or force a tool |
| `response_format` | object | `{type:"json_object"}` or `{type:"json_schema", json_schema:{...}}` (Structured Outputs) |
| `presence_penalty` / `frequency_penalty` | number | -2 to 2 |
| `user` | string | End-user id for abuse monitoring |

> Use `max_completion_tokens` for reasoning models (`o3`, `o4-mini`); `max_tokens` is rejected there.

## Response schema

```json
{
  "id": "chatcmpl-...",
  "object": "chat.completion",
  "created": 1730000000,
  "model": "gpt-4o-mini-2024-07-18",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "...",
        "tool_calls": null
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 20,
    "completion_tokens": 15,
    "total_tokens": 35
  }
}
```

`finish_reason`: `stop` (done), `length` (hit token cap), `tool_calls` (model wants a tool), `content_filter`.

## Basic example

### Python

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

resp = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[
        {"role": "system", "content": "You are a helpful assistant."},
        {"role": "user", "content": "Explain TCP in one sentence."},
    ],
    temperature=0.3,
    max_tokens=80,
)
print(resp.choices[0].message.content)
```

### curl

```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-4o-mini",
    "messages": [
      {"role":"system","content":"You are a helpful assistant."},
      {"role":"user","content":"Explain TCP in one sentence."}
    ],
    "temperature": 0.3,
    "max_tokens": 80
  }'
```

## Multi-turn conversation

The API is stateless — resend the full history each turn.

```python
history = [{"role": "system", "content": "You are concise."}]

def ask(user_text):
    history.append({"role": "user", "content": user_text})
    r = client.chat.completions.create(
        model="gpt-4o-mini", messages=history, max_tokens=120
    )
    reply = r.choices[0].message.content
    history.append({"role": "assistant", "content": reply})
    return reply

print(ask("What's the capital of France?"))
print(ask("And its population, roughly?"))  # remembers context
```

## Tool / function calling

Let the model request a function call; you execute it and feed the result back.

```python
import json, os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

tools = [{
    "type": "function",
    "function": {
        "name": "get_weather",
        "description": "Get current weather for a city",
        "parameters": {
            "type": "object",
            "properties": {"city": {"type": "string"}},
            "required": ["city"],
            "additionalProperties": False,
        },
    },
}]

def get_weather(city):
    return {"city": city, "temp_c": 21, "condition": "sunny"}

messages = [{"role": "user", "content": "What's the weather in Paris?"}]

# 1) Model decides to call the tool
r = client.chat.completions.create(
    model="gpt-4o-mini", messages=messages, tools=tools,
    tool_choice="auto", max_tokens=200,
)
msg = r.choices[0].message
messages.append(msg)

# 2) Execute requested tool calls
if msg.tool_calls:
    for call in msg.tool_calls:
        args = json.loads(call.function.arguments)
        result = get_weather(**args)
        messages.append({
            "role": "tool",
            "tool_call_id": call.id,
            "content": json.dumps(result),
        })

    # 3) Model produces final answer using tool output
    final = client.chat.completions.create(
        model="gpt-4o-mini", messages=messages, max_tokens=120
    )
    print(final.choices[0].message.content)
```

`tool_choice` values: `"auto"` (model decides), `"none"` (never), `"required"` (must call some tool), or `{"type":"function","function":{"name":"get_weather"}}` (force one).

See `04-agent-integrations/02-function-tool-calling.md` for the full loop.

## Structured Outputs (JSON Schema)

Guarantee the response matches a schema.

```python
schema = {
    "name": "person",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "name": {"type": "string"},
            "age": {"type": "integer"},
            "email": {"type": "string"},
        },
        "required": ["name", "age", "email"],
        "additionalProperties": False,
    },
}

r = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user",
               "content": "Extract: John Doe, 32, john@example.com"}],
    response_format={"type": "json_schema", "json_schema": schema},
    max_tokens=100,
)
import json
print(json.loads(r.choices[0].message.content))
# {'name': 'John Doe', 'age': 32, 'email': 'john@example.com'}
```

Simpler `{"type":"json_object"}` forces valid JSON without a fixed schema (mention "JSON" in the prompt). See `06-recipes/03-structured-data-extraction.md`.

## Streaming (SSE)

```python
stream = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Count to 5 slowly."}],
    stream=True,
    max_tokens=50,
)
for chunk in stream:
    delta = chunk.choices[0].delta.content
    if delta:
        print(delta, end="", flush=True)
print()
```

Raw SSE: each line is `data: {json}` and the stream ends with `data: [DONE]`. See `05-production-patterns/03-streaming.md`.

## Vision input (image understanding)

```python
r = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{
        "role": "user",
        "content": [
            {"type": "text", "text": "What's in this image?"},
            {"type": "image_url",
             "image_url": {"url": "https://example.com/cat.jpg"}},
        ],
    }],
    max_tokens=100,
)
print(r.choices[0].message.content)
```

## Error handling

```python
from openai import OpenAI, APIError, RateLimitError, APITimeoutError
import time, os

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"], timeout=30, max_retries=0)

def chat_with_retry(messages, retries=5):
    for attempt in range(retries):
        try:
            return client.chat.completions.create(
                model="gpt-4o-mini", messages=messages, max_tokens=100
            )
        except RateLimitError:
            wait = 2 ** attempt
            print(f"429, retrying in {wait}s")
            time.sleep(wait)
        except APITimeoutError:
            print("timeout, retrying")
        except APIError as e:
            print("API error:", e)
            raise
    raise RuntimeError("exhausted retries")
```

## Cost tips

- Always set `max_tokens`.
- Use `gpt-4o-mini` unless quality demands more.
- `n>1` multiplies output cost — avoid in production.
- Trim/summarize long histories.

> Official reference: https://platform.openai.com/docs/api-reference/chat
