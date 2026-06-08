---
title: Streaming (SSE)
description: Stream OpenAI responses token-by-token via Server-Sent Events in the SDK and raw HTTP.
---

# Streaming (SSE)

Set `stream: true` to receive output incrementally as **Server-Sent Events** instead of waiting for the full response. This makes UIs feel instant.

## How SSE works here

Each event arrives as a line:

```
data: {"choices":[{"delta":{"content":"Hel"}}]}
data: {"choices":[{"delta":{"content":"lo"}}]}
data: [DONE]
```

You accumulate `delta.content` pieces. The stream ends with `data: [DONE]`.

## Chat Completions (Python SDK)

```python
import os
from openai import OpenAI
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

stream = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Explain rainbows briefly."}],
    stream=True,
    max_tokens=150,
)
full = []
for chunk in stream:
    piece = chunk.choices[0].delta.content
    if piece:
        full.append(piece)
        print(piece, end="", flush=True)
print()
text = "".join(full)
```

### Getting usage while streaming

```python
stream = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "hi"}],
    stream=True, max_tokens=20,
    stream_options={"include_usage": True},  # final chunk carries usage
)
usage = None
for chunk in stream:
    if chunk.usage:
        usage = chunk.usage
    elif chunk.choices and chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="")
print("\n", usage)
```

## Responses API (typed events)

```python
with client.responses.stream(
    model="gpt-4o-mini", input="Write a haiku about the sea.", max_output_tokens=60
) as stream:
    for event in stream:
        if event.type == "response.output_text.delta":
            print(event.delta, end="", flush=True)
    final = stream.get_final_response()
print("\n", final.usage)
```

## Node SDK

```javascript
const stream = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Explain tides." }],
  stream: true,
  max_tokens: 150,
});
for await (const chunk of stream) {
  const piece = chunk.choices[0]?.delta?.content;
  if (piece) process.stdout.write(piece);
}
```

## Raw HTTP (curl)

```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"count to 3"}],"stream":true,"max_tokens":20}' \
  --no-buffer
```

## Passing a stream through your backend to the browser

Re-emit deltas as your own SSE (see `03-code-examples/05-node-express-backend.md`). The browser reads it with `fetch` + a `ReadableStream` reader (see `03-code-examples/06-react-frontend-example.md`).

```javascript
res.setHeader("Content-Type", "text/event-stream");
for await (const chunk of stream) {
  const delta = chunk.choices[0]?.delta?.content;
  if (delta) res.write(`data: ${JSON.stringify({ delta })}\n\n`);
}
res.write("data: [DONE]\n\n");
res.end();
```

## Gotchas

| Issue | Fix |
|-------|-----|
| Buffering hides output | Disable proxy/server buffering; flush per chunk |
| No usage in stream | Add `stream_options={"include_usage": true}` |
| Partial JSON for tool calls | Tool-call args stream in fragments; accumulate then `JSON.parse` |
| Client disconnect | Abort the upstream request to stop billing |
| Errors mid-stream | Emit an error event; handle on client |

## When NOT to stream

Batch jobs, server-to-server calls where you only need the final text, and structured-output extraction (you need the complete JSON anyway) — skip streaming there.
