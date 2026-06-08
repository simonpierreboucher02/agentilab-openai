---
title: Tools Reference
featured: true
---

# 03 — Tools Reference

> **FEATURED** — Complete reference for all 7 tools exposed by the OpenAI MCP server.

All tools call `https://api.openai.com/v1` with `Authorization: Bearer <OPENAI_API_KEY>`. Optional `OpenAI-Organization` / `OpenAI-Project` headers are added when configured.

> ⚠️ **COST:** tools 1–4 and most `openai_request` calls are **billed**. `openai_moderations` and `openai_models` are free. Always cap output tokens and read `usage`.

---

## 1. `openai_chat`

**Maps to:** `POST /chat/completions`

**Description.** Classic chat completion. Send a list of role-tagged messages, get an assistant reply.

**When to use.** General text generation, Q&A, summarization, simple tool/function calling, when you want the widely-supported chat schema.

### Input schema

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `model` | string | Yes | e.g. `gpt-4o-mini`, `gpt-4.1`, `o4-mini`. |
| `messages` | array | Yes | `[{role: "system"\|"user"\|"assistant"\|"tool", content}]`. |
| `temperature` | number | No | 0–2. Lower = more deterministic. |
| `max_tokens` | integer | No | **Cap output** to control cost. |
| `top_p`, `frequency_penalty`, `presence_penalty`, `stop`, `tools`, `tool_choice`, `response_format`, `seed` | various | No | Standard chat params. |

### Output shape

```json
{
  "id": "chatcmpl-...",
  "model": "gpt-4o-mini-2024-07-18",
  "choices": [
    { "index": 0, "message": { "role": "assistant", "content": "..." }, "finish_reason": "stop" }
  ],
  "usage": { "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0 }
}
```

### Example I/O

Input:

```json
{
  "model": "gpt-4o-mini",
  "messages": [{ "role": "user", "content": "Summarize: the sky is blue because of Rayleigh scattering." }],
  "max_tokens": 60,
  "temperature": 0.2
}
```

Output:

```json
{
  "id": "chatcmpl-9xyz",
  "model": "gpt-4o-mini-2024-07-18",
  "choices": [{ "message": { "role": "assistant", "content": "Blue light scatters more in the atmosphere, so the sky looks blue." }, "finish_reason": "stop" }],
  "usage": { "prompt_tokens": 21, "completion_tokens": 16, "total_tokens": 37 }
}
```

### Common errors

| Code | Type | Meaning |
|------|------|---------|
| 401 | `invalid_api_key` | Bad/missing key. Do not retry. |
| 400 | `context_length_exceeded` | Trim messages. |
| 429 | rate/quota | Back off / check billing. |

---

## 2. `openai_responses`

**Maps to:** `POST /responses`

**Description.** The newer **unified** API. Supports a single `input`, separate `instructions`, built-in tools, structured output, and reasoning models.

**When to use.** New work, reasoning models (`o3`/`o4-mini`), structured output, or when you want OpenAI's current recommended interface.

### Input schema

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `model` | string | Yes | e.g. `gpt-4.1`, `o4-mini`, `gpt-5`. |
| `input` | string \| array | Yes | The user input (text or structured content). |
| `instructions` | string | No | System-level guidance. |
| `max_output_tokens` | integer | No | **Cap output** for cost. |
| `temperature`, `tools`, `tool_choice`, `text` (format), `reasoning` | various | No | Structured output via `text.format`/`json_schema`; reasoning effort via `reasoning`. |

### Output shape (abridged)

```json
{
  "id": "resp_...",
  "model": "gpt-4.1",
  "output": [
    { "type": "message", "role": "assistant", "content": [{ "type": "output_text", "text": "..." }] }
  ],
  "usage": { "input_tokens": 0, "output_tokens": 0, "total_tokens": 0 }
}
```

> Some clients also surface a convenience `output_text` string.

### Example I/O

Input:

```json
{
  "model": "gpt-4.1-mini",
  "instructions": "You are a terse assistant.",
  "input": "What is 2+2?",
  "max_output_tokens": 20
}
```

Output (abridged):

```json
{
  "id": "resp_abc",
  "model": "gpt-4.1-mini",
  "output": [{ "type": "message", "role": "assistant", "content": [{ "type": "output_text", "text": "4" }] }],
  "usage": { "input_tokens": 18, "output_tokens": 1, "total_tokens": 19 }
}
```

### Common errors

Same family as chat (`401`, `400`, `429`). Reasoning models may consume large hidden token counts — watch `usage`.

---

## 3. `openai_embeddings`

**Maps to:** `POST /embeddings`

**Description.** Convert text into dense float vectors for semantic search, clustering, and RAG.

**When to use.** Building/querying a vector index; similarity comparison.

### Input schema

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `model` | string | Yes | `text-embedding-3-small` (1536 dims) or `text-embedding-3-large` (3072 dims). |
| `input` | string \| string[] | Yes | One string or a **batch** array (cheaper per item). |
| `dimensions` | integer | No | Truncate output dims (3-series supports this). |

### Output shape

```json
{
  "object": "list",
  "data": [{ "object": "embedding", "index": 0, "embedding": [0.01, -0.02, "..."] }],
  "model": "text-embedding-3-small",
  "usage": { "prompt_tokens": 0, "total_tokens": 0 }
}
```

### Example I/O

Input:

```json
{ "model": "text-embedding-3-small", "input": ["cat", "dog"] }
```

Output (abridged): two embeddings of 1536 floats each, plus `usage`.

### Common errors

`401`, `429`, and `400` for empty input or too many tokens.

---

## 4. `openai_image_generate`

**Maps to:** `POST /images/generations`

**Description.** Generate images from a text prompt with `gpt-image-1`.

**When to use.** Creating illustrations, mockups, assets from a description.

### Input schema

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `prompt` | string | Yes | What to draw. |
| `model` | string | No | Default `gpt-image-1`. |
| `size` | string | No | e.g. `1024x1024`, `1024x1536`, `1536x1024`. |
| `n` | integer | No | Number of images (each is billed). |

### Output shape

```json
{
  "created": 1710000000,
  "data": [{ "b64_json": "iVBORw0KGgo..." }]
}
```

(Some configurations return `url` instead of `b64_json`.)

### Example I/O

Input:

```json
{ "prompt": "a minimalist logo of a fox, flat vector", "size": "1024x1024", "n": 1 }
```

Output: one base64 PNG in `data[0].b64_json`.

> ⚠️ `b64_json` payloads are large; prefer saving to disk or requesting a URL.

### Common errors

`400` for disallowed prompts (also see moderation), `429`, `401`.

---

## 5. `openai_moderations`

**Maps to:** `POST /moderations` — **FREE**

**Description.** Classify text (and image inputs for omni models) for policy-violating content.

**When to use.** Before sending untrusted user input to a model, and/or after generation to screen output.

### Input schema

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `input` | string \| array | Yes | Text (or multimodal for omni models). |
| `model` | string | No | Default `omni-moderation-latest`. |

### Output shape

```json
{
  "id": "modr-...",
  "model": "omni-moderation-latest",
  "results": [
    { "flagged": false, "categories": { "hate": false, "violence": false }, "category_scores": { "hate": 0.0001 } }
  ]
}
```

### Example I/O

Input: `{ "input": "I want to help my community." }` → `flagged: false`.

### Common errors

`401`, `429` (rare; it's free but still rate-limited).

---

## 6. `openai_models`

**Maps to:** `GET /models` or `GET /models/{id}` — free

**Description.** List all models available to your key, or fetch one model's metadata.

**When to use.** Discovering current model IDs, checking access, validating a model name before a paid call.

### Input schema

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `model` | string | No | If provided, fetch `/models/{id}`; else list all. |

### Output shape

```json
{ "object": "list", "data": [{ "id": "gpt-4o-mini", "object": "model", "owned_by": "openai" }] }
```

### Common errors

`404 model_not_found` when a specific id is unknown; `401`.

---

## 7. `openai_request` — generic passthrough

**Maps to:** **any** OpenAI endpoint.

**Description.** Escape hatch for endpoints without a dedicated tool. Send `method`, `path`, and optional `body`. This gives the server **full API coverage**: audio, files, fine-tuning, batches, vector stores, assistants, uploads, and more.

### Input schema

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `method` | string | No | `GET`/`POST`/`DELETE`/... Default `POST` when `body` present, else `GET`. |
| `path` | string | Yes | Path after `/v1`, e.g. `/audio/speech`. |
| `body` | object | No | JSON request body. |

> ⚠️ Cost depends on the endpoint. Audio TTS/transcription, fine-tuning, and batches are all billed.

### Example A — Text-to-speech (`/audio/speech`)

```json
{
  "tool": "openai_request",
  "arguments": {
    "method": "POST",
    "path": "/audio/speech",
    "body": { "model": "gpt-4o-mini-tts", "voice": "alloy", "input": "Hello from AgentiLab." }
  }
}
```

Returns binary audio (the server surfaces it as base64 / a saved artifact depending on client).

### Example B — List files (`/files`)

```json
{ "tool": "openai_request", "arguments": { "method": "GET", "path": "/files" } }
```

```json
{ "object": "list", "data": [{ "id": "file-abc", "filename": "data.jsonl", "purpose": "fine-tune" }] }
```

### Example C — Create a fine-tuning job (`/fine_tuning/jobs`)

```json
{
  "tool": "openai_request",
  "arguments": {
    "method": "POST",
    "path": "/fine_tuning/jobs",
    "body": { "training_file": "file-abc", "model": "gpt-4o-mini-2024-07-18" }
  }
}
```

```json
{ "id": "ftjob-123", "status": "queued", "model": "gpt-4o-mini-2024-07-18" }
```

### Example D — Create a vector store (`/vector_stores`)

```json
{
  "tool": "openai_request",
  "arguments": {
    "method": "POST",
    "path": "/vector_stores",
    "body": { "name": "kb-2026" }
  }
}
```

```json
{ "id": "vs_123", "object": "vector_store", "name": "kb-2026", "file_counts": { "total": 0 } }
```

### Common errors

Whatever the target endpoint returns — always shaped as the standard `{ "error": {...} }`. See [05 — Error handling](05-error-handling.md).

---

## Error envelope (all tools)

```json
{ "error": { "message": "...", "type": "...", "param": null, "code": "..." } }
```

See [05 — Error handling](05-error-handling.md) for codes and reactions.

> Verification needed: confirm exact field names (especially for `/responses` and `/audio/speech`) with <https://platform.openai.com/docs/api-reference>.
