# 05 — Error Handling

All OpenAI errors are returned in a consistent envelope. The server preserves this shape and redacts any secrets first.

## Error envelope

```json
{
  "error": {
    "message": "Human-readable explanation.",
    "type": "invalid_request_error",
    "param": "model",
    "code": "model_not_found"
  }
}
```

| Field | Meaning |
|-------|---------|
| `message` | What went wrong. |
| `type` | Error category (e.g. `invalid_request_error`, `rate_limit_error`). |
| `param` | The offending parameter, if any. |
| `code` | Machine-readable code (e.g. `invalid_api_key`, `context_length_exceeded`). |

## Status codes and reactions

| HTTP | Typical `code` | Cause | Correct reaction |
|------|----------------|-------|------------------|
| **401** | `invalid_api_key` | Missing / wrong / revoked key | **Fix the key. DO NOT retry** — retrying wastes time and never succeeds. |
| **429** | rate limit / `insufficient_quota` | Too many requests, or no billing credit | If rate: back off and retry with exponential delay. If quota: stop and tell the user to add credit. |
| **400** | `invalid_request_error`, `context_length_exceeded` | Bad params or prompt too long | Fix params / trim input. Do not blindly retry. |
| **404** | `model_not_found` | Unknown model or no access | Verify with `openai_models`; pick a valid model. |
| **500 / 503** | `server_error` | Transient OpenAI issue | Retry with backoff (the server does this automatically). |

## Automatic retries

The server retries **429** and **5xx** up to `OPENAI_MAX_RETRIES` (default `3`) with exponential backoff. It does **not** retry `401` or `400` because they are deterministic failures.

To disable automatic retries (e.g. to handle quota yourself):

```bash
export OPENAI_MAX_RETRIES=0
```

## Distinguishing rate-limit vs. quota (both 429)

- **Rate limit:** you're sending too fast. The right move is to slow down. Often includes `Retry-After`.
- **Quota / billing:** `insufficient_quota`. Retrying never helps — the account needs credit or a higher limit.

Read the `message`/`code` to tell them apart before deciding to retry.

## Agent guidance

1. Parse `error.code` first; branch on it.
2. Never loop-retry a `401` or `400`.
3. For `429`, respect backoff; cap total attempts to avoid runaway cost/time.
4. Surface `error.message` to the user verbatim (it's already redacted).
5. For `context_length_exceeded`, trim or summarize input, or switch to a larger-context model.

## Timeouts

If a request exceeds `OPENAI_TIMEOUT_MS` (default `60000`), the server aborts and returns a timeout error. Increase the value for long reasoning calls (`o3`).

## Next steps

- [06 — Agent usage](06-agent-usage.md)
- [08 — Troubleshooting](08-troubleshooting.md)

> Verification needed: confirm error codes and `Retry-After` behavior with <https://platform.openai.com/docs/api-reference>.
