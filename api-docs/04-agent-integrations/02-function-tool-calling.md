---
title: Function / Tool Calling
description: The OpenAI native tool-calling protocol and the full request-execute-respond loop.
---

# Function / Tool Calling

Tool calling lets the model request that **you** run a function with structured arguments. The model never executes code itself — it emits a JSON call; you run it and return the result.

## The protocol

```mermaid
sequenceDiagram
    participant U as Your code
    participant M as Model
    participant F as Your function
    U->>M: messages + tools
    M-->>U: tool_calls (name + JSON args)
    U->>F: execute(name, args)
    F-->>U: result
    U->>M: messages + tool result
    M-->>U: final answer
```

## 1) Define tools

Each tool is a JSON Schema describing the function and its parameters. Use `strict: true` and `additionalProperties: false` for reliable arguments.

```python
tools = [{
    "type": "function",
    "function": {
        "name": "get_weather",
        "description": "Get current weather for a city.",
        "parameters": {
            "type": "object",
            "properties": {
                "city": {"type": "string", "description": "City name"},
                "unit": {"type": "string", "enum": ["c", "f"]},
            },
            "required": ["city", "unit"],
            "additionalProperties": False,
        },
        "strict": True,
    },
}]
```

## 2) tool_choice options

| Value | Behavior |
|-------|----------|
| `"auto"` (default) | Model decides whether to call a tool |
| `"none"` | Never call a tool (text only) |
| `"required"` | Must call some tool |
| `{"type":"function","function":{"name":"get_weather"}}` | Force a specific tool |

## 3) Full loop (Python)

```python
import json, os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

def get_weather(city, unit):
    temp = 21 if unit == "c" else 70
    return {"city": city, "temp": temp, "unit": unit, "sky": "clear"}

messages = [{"role": "user", "content": "Weather in Paris in celsius?"}]

while True:
    r = client.chat.completions.create(
        model="gpt-4o-mini", messages=messages,
        tools=tools, tool_choice="auto", max_tokens=300,
    )
    msg = r.choices[0].message
    messages.append(msg)

    if not msg.tool_calls:
        print(msg.content)   # final answer
        break

    for call in msg.tool_calls:
        args = json.loads(call.function.arguments)
        if call.function.name == "get_weather":
            result = get_weather(**args)
        else:
            result = {"error": "unknown tool"}
        messages.append({
            "role": "tool",
            "tool_call_id": call.id,        # must match the call
            "content": json.dumps(result),
        })
```

## Parallel tool calls

A single assistant turn can contain **multiple** `tool_calls`. Execute them all and append one `tool` message per call (each with its `tool_call_id`) before the next model turn.

```python
for call in msg.tool_calls:   # may be several
    args = json.loads(call.function.arguments)
    result = dispatch(call.function.name, args)
    messages.append({"role": "tool", "tool_call_id": call.id,
                     "content": json.dumps(result)})
```

## Node version

```javascript
const tools = [{
  type: "function",
  function: {
    name: "get_weather",
    description: "Get current weather for a city.",
    parameters: {
      type: "object",
      properties: { city: { type: "string" }, unit: { type: "string", enum: ["c", "f"] } },
      required: ["city", "unit"],
      additionalProperties: false,
    },
    strict: true,
  },
}];

const messages = [{ role: "user", content: "Weather in Tokyo in c?" }];
while (true) {
  const r = await client.chat.completions.create({
    model: "gpt-4o-mini", messages, tools, max_tokens: 300,
  });
  const msg = r.choices[0].message;
  messages.push(msg);
  if (!msg.tool_calls) { console.log(msg.content); break; }
  for (const call of msg.tool_calls) {
    const args = JSON.parse(call.function.arguments);
    const result = { city: args.city, temp: 18, unit: args.unit };
    messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
  }
}
```

## Responses API equivalent

In the Responses API, function tools work similarly; you append `function_call_output` items keyed by `call_id`. Built-in tools (`web_search`, `file_search`, `code_interpreter`) run server-side with no loop on your end.

## Best practices

- Clear `description`s — the model picks tools from them.
- `strict: true` + `additionalProperties: false` → reliable args.
- Validate args before executing (treat them as untrusted).
- Return concise JSON results — they cost input tokens on the next turn.
- Cap iterations to avoid loops; set `max_tokens`.
