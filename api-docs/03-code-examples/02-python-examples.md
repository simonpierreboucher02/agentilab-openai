---
title: Python Examples
description: Runnable Python examples with the official openai SDK and raw HTTP (requests).
---

# Python Examples

```bash
pip install openai
export OPENAI_API_KEY="sk-..."
```

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
```

## Chat

```python
r = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Explain mitosis briefly."}],
    max_tokens=120,
)
print(r.choices[0].message.content)
print(r.usage)
```

## Streaming

```python
stream = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Write a 2-line poem."}],
    stream=True, max_tokens=40,
)
for chunk in stream:
    piece = chunk.choices[0].delta.content
    if piece:
        print(piece, end="", flush=True)
print()
```

## Responses API

```python
r = client.responses.create(
    model="gpt-4o-mini", input="One fact about octopuses.", max_output_tokens=40,
)
print(r.output_text)
```

## Structured outputs

```python
import json

schema = {
    "name": "invoice", "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "vendor": {"type": "string"},
            "total": {"type": "number"},
            "currency": {"type": "string"},
        },
        "required": ["vendor", "total", "currency"],
        "additionalProperties": False,
    },
}
r = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user",
               "content": "Invoice from Acme Corp for 249.99 USD"}],
    response_format={"type": "json_schema", "json_schema": schema},
    max_tokens=80,
)
print(json.loads(r.choices[0].message.content))
```

## Embeddings + similarity

```python
import numpy as np

def embed(texts):
    r = client.embeddings.create(model="text-embedding-3-small", input=texts)
    return [d.embedding for d in sorted(r.data, key=lambda d: d.index)]

def cosine(a, b):
    a, b = np.array(a), np.array(b)
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))

v = embed(["how to bake bread", "recipe for sourdough loaf", "car maintenance"])
print("bread vs sourdough:", cosine(v[0], v[1]))
print("bread vs car:", cosine(v[0], v[2]))
```

## Function calling

```python
import json

tools = [{
    "type": "function",
    "function": {
        "name": "add",
        "description": "Add two numbers",
        "parameters": {
            "type": "object",
            "properties": {"a": {"type": "number"}, "b": {"type": "number"}},
            "required": ["a", "b"], "additionalProperties": False,
        },
    },
}]
messages = [{"role": "user", "content": "What is 21 + 21?"}]
r = client.chat.completions.create(model="gpt-4o-mini", messages=messages,
                                   tools=tools, max_tokens=100)
msg = r.choices[0].message
messages.append(msg)
for call in msg.tool_calls or []:
    args = json.loads(call.function.arguments)
    result = args["a"] + args["b"]
    messages.append({"role": "tool", "tool_call_id": call.id,
                     "content": str(result)})
final = client.chat.completions.create(model="gpt-4o-mini", messages=messages,
                                       max_tokens=40)
print(final.choices[0].message.content)
```

## Image generation

```python
import base64
r = client.images.generate(model="gpt-image-1",
                           prompt="a paper airplane over a city", size="1024x1024", n=1)
open("plane.png", "wb").write(base64.b64decode(r.data[0].b64_json))
```

## TTS

```python
client.audio.speech.create(
    model="tts-1", voice="nova", input="Generated with Python."
).stream_to_file("out.mp3")
```

## Transcription

```python
with open("out.mp3", "rb") as f:
    t = client.audio.transcriptions.create(model="whisper-1", file=f,
                                            response_format="text")
print(t)
```

## Moderation

```python
m = client.moderations.create(model="omni-moderation-latest", input="check me")
print(m.results[0].flagged)
```

## Error handling + retry

```python
import time, random
from openai import RateLimitError, APITimeoutError, InternalServerError

def safe_chat(messages, attempts=5):
    for i in range(attempts):
        try:
            return client.chat.completions.create(
                model="gpt-4o-mini", messages=messages, max_tokens=100)
        except (RateLimitError, APITimeoutError, InternalServerError):
            time.sleep(min(2 ** i + random.random(), 30))
    raise RuntimeError("failed after retries")

print(safe_chat([{"role": "user", "content": "hi"}]).choices[0].message.content)
```

## Raw HTTP with requests (no SDK)

```python
import os, requests

resp = requests.post(
    "https://api.openai.com/v1/chat/completions",
    headers={
        "Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}",
        "Content-Type": "application/json",
    },
    json={
        "model": "gpt-4o-mini",
        "messages": [{"role": "user", "content": "hi"}],
        "max_tokens": 20,
    },
    timeout=30,
)
resp.raise_for_status()
data = resp.json()
print(data["choices"][0]["message"]["content"])
```

## Raw HTTP streaming with requests

```python
import os, json, requests

with requests.post(
    "https://api.openai.com/v1/chat/completions",
    headers={"Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}",
             "Content-Type": "application/json"},
    json={"model": "gpt-4o-mini",
          "messages": [{"role": "user", "content": "count to 3"}],
          "stream": True, "max_tokens": 30},
    stream=True, timeout=60,
) as r:
    for line in r.iter_lines():
        if not line:
            continue
        line = line.decode()
        if line.startswith("data: "):
            payload = line[6:]
            if payload == "[DONE]":
                break
            delta = json.loads(payload)["choices"][0]["delta"].get("content")
            if delta:
                print(delta, end="", flush=True)
print()
```
