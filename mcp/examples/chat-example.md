# Example — `openai_chat`

A complete walkthrough of a chat completion call through the OpenAI MCP server.

> ⚠️ **Billed call.** Always set `max_tokens` and prefer `gpt-4o-mini`.

## Goal

Get a short, deterministic summary of a paragraph using the cheapest capable model.

## Request

```json
{
  "tool": "openai_chat",
  "arguments": {
    "model": "gpt-4o-mini",
    "messages": [
      { "role": "system", "content": "You summarize text in one sentence. Be factual." },
      { "role": "user", "content": "Photosynthesis is the process by which green plants use sunlight to synthesize foods from carbon dioxide and water, releasing oxygen as a byproduct." }
    ],
    "temperature": 0.2,
    "max_tokens": 60
  }
}
```

## Response

```json
{
  "id": "chatcmpl-9abc123",
  "object": "chat.completion",
  "model": "gpt-4o-mini-2024-07-18",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Plants use sunlight to convert carbon dioxide and water into food, releasing oxygen."
      },
      "finish_reason": "stop"
    }
  ],
  "usage": { "prompt_tokens": 41, "completion_tokens": 16, "total_tokens": 57 }
}
```

## Reading the result

- The answer is in `choices[0].message.content`.
- `finish_reason: "stop"` means the model completed naturally. `"length"` would mean it hit `max_tokens` (raise the cap if truncated).
- `usage.total_tokens` (57) is what you're billed for — report it.

## Tool / function calling variant

```json
{
  "tool": "openai_chat",
  "arguments": {
    "model": "gpt-4o-mini",
    "messages": [{ "role": "user", "content": "What's the weather in Paris?" }],
    "tools": [
      {
        "type": "function",
        "function": {
          "name": "get_weather",
          "parameters": {
            "type": "object",
            "properties": { "city": { "type": "string" } },
            "required": ["city"]
          }
        }
      }
    ],
    "tool_choice": "auto",
    "max_tokens": 100
  }
}
```

When the model wants a tool, `choices[0].message.tool_calls` is populated and `finish_reason` is `"tool_calls"`. Execute the tool, append a `role: "tool"` message, and call again.

## Structured output (JSON)

```json
{
  "tool": "openai_chat",
  "arguments": {
    "model": "gpt-4o-mini",
    "messages": [{ "role": "user", "content": "Give name and age for: John is 30." }],
    "response_format": { "type": "json_object" },
    "max_tokens": 50
  }
}
```

## Cost tips

- `gpt-4o-mini` is a strong cheap default; escalate to `gpt-4.1`/`gpt-4o` only if quality is insufficient.
- Keep `max_tokens` tight.
- Lower `temperature` (e.g. 0–0.3) for consistent, repeatable output.

> Verification needed: confirm tool-calling and `response_format` fields with <https://platform.openai.com/docs/api-reference>.
