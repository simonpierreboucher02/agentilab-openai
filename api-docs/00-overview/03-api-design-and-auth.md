---
title: API Design & Authentication
description: How OpenAI API requests are structured, authenticated, and how responses and errors are shaped.
---

# API Design & Authentication

## Base URL

```
https://api.openai.com/v1
```

All endpoints are paths under this base, e.g. `https://api.openai.com/v1/chat/completions`.

## Authentication

Every request must include a Bearer token:

```
Authorization: Bearer <OPENAI_API_KEY>
```

Most JSON endpoints also require:

```
Content-Type: application/json
```

### Optional scoping headers

| Header | Purpose |
|--------|---------|
| `OpenAI-Organization` | Attribute usage/billing to a specific organization (`org_...`) |
| `OpenAI-Project` | Attribute usage to a specific project (`proj_...`), enables fine-grained key scoping |

```bash
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "OpenAI-Organization: org_xxxx" \
  -H "OpenAI-Project: proj_xxxx"
```

## Request shape

Most endpoints accept a JSON body. Audio transcription/edit endpoints use `multipart/form-data` (file upload). Audio TTS returns **binary** audio, not JSON.

```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"hi"}],"max_tokens":20}'
```

## Response shape

JSON endpoints return an object with an `id`, the `model` used, the result payload, and a `usage` object reporting token counts (which drive billing).

```json
{
  "id": "chatcmpl-...",
  "model": "gpt-4o-mini-2024-07-18",
  "choices": [ { "index": 0, "message": { "role": "assistant", "content": "Hi!" }, "finish_reason": "stop" } ],
  "usage": { "prompt_tokens": 8, "completion_tokens": 2, "total_tokens": 10 }
}
```

## Error shape

Errors return an HTTP status code and a body:

```json
{
  "error": {
    "message": "Incorrect API key provided: sk-***",
    "type": "invalid_request_error",
    "param": null,
    "code": "invalid_api_key"
  }
}
```

| Status | Meaning | Common `code` |
|--------|---------|---------------|
| 400 | Bad request (params, too many tokens) | `invalid_request_error`, `context_length_exceeded` |
| 401 | Bad/missing key | `invalid_api_key` |
| 403 | Not allowed (region/permission) | — |
| 404 | Unknown model/resource | `model_not_found` |
| 429 | Rate limit OR no credits | rate limit, `insufficient_quota` |
| 5xx | OpenAI server error | `server_error` |

See `02-api-reference/10-errors-and-rate-limits.md` for retry strategy.

## Rate-limit headers

Responses include headers like `x-ratelimit-limit-requests`, `x-ratelimit-remaining-tokens`, and `retry-after` (on 429). Respect `retry-after` when present.

## Idempotency

The SDKs send an `Idempotency-Key` automatically on retries so a retried POST is not double-charged. With raw HTTP you can supply your own:

```
Idempotency-Key: <uuid>
```

## Design principles to remember

1. **Stateless** — resend conversation history each turn (or use `previous_response_id` on Responses).
2. **Token-metered** — every call returns `usage`; watch it.
3. **Cap output** — set `max_tokens` / `max_output_tokens` on every call.
4. **Stream when interactive** — `stream: true` gives SSE chunks.

> Official reference: https://platform.openai.com/docs/api-reference
