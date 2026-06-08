---
title: Troubleshooting
description: Diagnose and fix common OpenAI API errors.
---

# Troubleshooting

## 401 — invalid_api_key

```json
{"error":{"code":"invalid_api_key","message":"Incorrect API key provided"}}
```

- Verify `OPENAI_API_KEY` is set and matches a current key.
- Recreate the key if revoked; copy the full `sk-...` value (it's shown once).
- Check for stray whitespace/quotes in env vars.
- If using org/project headers, ensure the key belongs to that org/project.

```bash
echo "${OPENAI_API_KEY:0:7}..."   # should print sk-...
curl https://api.openai.com/v1/models -H "Authorization: Bearer $OPENAI_API_KEY" | head -c 100
```

## 429 — insufficient_quota

```json
{"error":{"code":"insufficient_quota","message":"You exceeded your current quota"}}
```

This is **not** a rate limit — you have no credits/billing. Add a payment method or credits in https://platform.openai.com/account/billing. Retrying won't help.

## 429 — rate_limit_exceeded

You're sending too many requests/tokens per minute. Fixes:

- Exponential backoff + honor `retry-after` (see `05-production-patterns/02-rate-limits-and-retries.md`).
- Reduce concurrency.
- Batch requests / use the Batch API.
- Request a tier increase (raise cumulative spend / contact support).

## 404 — model_not_found

```json
{"error":{"code":"model_not_found","message":"The model 'gpt-foo' does not exist or you do not have access"}}
```

- Check spelling and that the model exists (`GET /models`).
- Some models require a higher tier or specific access.
- Use a pinned snapshot only if your account has it.

## 400 — context_length_exceeded

```json
{"error":{"code":"context_length_exceeded","message":"maximum context length is N tokens"}}
```

- Trim/summarize the conversation history.
- Retrieve fewer RAG chunks (lower `k`).
- Lower `max_tokens` so input + output fit.
- Use a larger-context model.

```python
import tiktoken
enc = tiktoken.get_encoding("cl100k_base")
print(len(enc.encode(my_prompt)))  # check before sending
```

## 400 — invalid_request_error

Bad parameters. Read `error.param` to find the offender. Common cases:
- `max_tokens` on a reasoning model → use `max_completion_tokens`.
- Malformed `messages` (missing role/content).
- Invalid JSON Schema in `response_format`.

## Empty or truncated output

- `finish_reason: "length"` → you hit `max_tokens`; raise it.
- Reasoning models consumed the budget on reasoning tokens → raise `max_completion_tokens`.

## Timeouts / connection errors

- Set a client timeout and retry transient errors.
- Check https://status.openai.com for incidents.
- For long generations or images, increase the timeout.

## Streaming shows nothing

- Disable proxy/server response buffering.
- Flush each chunk.
- Ensure you're reading `delta.content`, not `message.content`.

## Tool calls don't fire

- Ensure `tools` are well-described; the model picks from descriptions.
- Try `tool_choice="required"` to force a call.
- Use `strict: true` + `additionalProperties: false` for valid args.

## Wrong organization billed

Set `OpenAI-Organization` / `OpenAI-Project` (or SDK `organization`/`project`) explicitly.

## Quick decision tree

```mermaid
flowchart TD
    A[Error] --> B{Status}
    B -->|401| C[Fix key]
    B -->|404| D[Check model name/access]
    B -->|400| E[Read error.param; fix request]
    B -->|429 insufficient_quota| F[Add billing]
    B -->|429 rate_limit| G[Backoff/reduce load]
    B -->|5xx/timeout| H[Retry w/ backoff; check status page]
```

> Error code reference: https://platform.openai.com/docs/guides/error-codes
