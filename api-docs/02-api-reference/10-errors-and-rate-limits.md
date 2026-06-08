---
title: Errors & Rate Limits
description: OpenAI error body shapes, status codes, the 429 distinction, retry strategy, and rate-limit headers.
---

# Errors & Rate Limits

## Error body shape

```json
{
  "error": {
    "message": "Rate limit reached for gpt-4o-mini ...",
    "type": "requests",
    "param": null,
    "code": "rate_limit_exceeded"
  }
}
```

| Field | Meaning |
|-------|---------|
| `message` | Human-readable description |
| `type` | Error category (`invalid_request_error`, `rate_limit_error`, `server_error`, ...) |
| `param` | The offending parameter (if any) |
| `code` | Machine-readable code (`invalid_api_key`, `insufficient_quota`, `context_length_exceeded`, `model_not_found`, ...) |

## Status codes

| Status | Meaning | Retry? |
|--------|---------|--------|
| 400 | Invalid request (bad params, too many tokens) | No — fix the request |
| 401 | `invalid_api_key` — bad/missing key | No — fix the key |
| 403 | Forbidden (region/permission) | No |
| 404 | `model_not_found` / unknown resource | No |
| 408 / timeout | Request timed out | Yes |
| 409 | Conflict | Maybe |
| 422 | Unprocessable | No |
| 429 | Rate limit **or** `insufficient_quota` | See below |
| 5xx | Server error | Yes (backoff) |

## The 429 distinction (important)

```mermaid
flowchart TD
    A[429 received] --> B{code?}
    B -->|rate_limit_exceeded| C[Too fast: backoff + retry]
    B -->|insufficient_quota| D[No credits: STOP, add billing]
```

- **`rate_limit_exceeded`** — you're sending too many requests/tokens per minute. Back off and retry; respect `retry-after`.
- **`insufficient_quota`** — your account has no credits/billing. Retrying will **not** help; add funds.

## Rate-limit headers

| Header | Meaning |
|--------|---------|
| `x-ratelimit-limit-requests` | RPM cap |
| `x-ratelimit-remaining-requests` | Requests left this window |
| `x-ratelimit-limit-tokens` | TPM cap |
| `x-ratelimit-remaining-tokens` | Tokens left this window |
| `retry-after` | Seconds to wait (on 429) |

## Retry with exponential backoff (Python)

```python
import os, time, random
from openai import OpenAI, RateLimitError, APITimeoutError, InternalServerError, APIConnectionError

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"], timeout=30, max_retries=0)

def with_retry(fn, max_attempts=6):
    for attempt in range(max_attempts):
        try:
            return fn()
        except RateLimitError as e:
            if getattr(e, "code", "") == "insufficient_quota":
                raise  # billing problem — don't retry
            delay = min(2 ** attempt + random.random(), 60)
            print(f"429 rate limit, retry in {delay:.1f}s")
            time.sleep(delay)
        except (APITimeoutError, APIConnectionError, InternalServerError):
            delay = min(2 ** attempt + random.random(), 60)
            print(f"transient error, retry in {delay:.1f}s")
            time.sleep(delay)
    raise RuntimeError("max retries exceeded")

resp = with_retry(lambda: client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "hi"}],
    max_tokens=10,
))
print(resp.choices[0].message.content)
```

## Node version

```javascript
import OpenAI from "openai";
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 30000, maxRetries: 0 });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function withRetry(fn, maxAttempts = 6) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      return await fn();
    } catch (e) {
      if (e?.code === "insufficient_quota") throw e;
      const retryable = e?.status === 429 || (e?.status >= 500) || e?.name === "APIConnectionError";
      if (!retryable) throw e;
      const delay = Math.min(2 ** i * 1000 + Math.random() * 1000, 60000);
      console.log(`retry in ${Math.round(delay)}ms`);
      await sleep(delay);
    }
  }
  throw new Error("max retries exceeded");
}
```

## SDK built-in retries

Both SDKs retry transient errors automatically (`max_retries`, default ~2). Set `max_retries=0` to control retries yourself, as above.

## Handling specific codes

```python
from openai import BadRequestError

try:
    client.chat.completions.create(model="gpt-4o-mini",
        messages=[{"role": "user", "content": huge_text}], max_tokens=100)
except BadRequestError as e:
    if e.code == "context_length_exceeded":
        print("Trim the input — too many tokens.")
    else:
        raise
```

See `05-production-patterns/02-rate-limits-and-retries.md` and `07-reference/03-troubleshooting.md`.

> Official reference: https://platform.openai.com/docs/guides/error-codes
