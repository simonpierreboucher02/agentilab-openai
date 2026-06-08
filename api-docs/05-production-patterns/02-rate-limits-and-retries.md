---
title: Rate Limits & Retries
description: Handle 429s with exponential backoff, respect Retry-After, and stay within TPM/RPM.
---

# Rate Limits & Retries

## Limits recap

- **RPM** — requests per minute (per model).
- **TPM** — tokens per minute (per model).
- Limits scale with your **usage tier**.
- Exceeding either → **429**.

Read remaining capacity from headers: `x-ratelimit-remaining-requests`, `x-ratelimit-remaining-tokens`.

## 429: two very different causes

| `code` | Meaning | Action |
|--------|---------|--------|
| `rate_limit_exceeded` | Too fast this minute | Backoff + retry |
| `insufficient_quota` | No credits/billing | **Stop** — add funds; retry won't help |

Always branch on `code` before retrying.

## Exponential backoff with jitter (Python)

```python
import time, random
from openai import RateLimitError, APITimeoutError, APIConnectionError, InternalServerError

def call_with_backoff(make_call, max_attempts=6, base=1.0, cap=60.0):
    for attempt in range(max_attempts):
        try:
            return make_call()
        except RateLimitError as e:
            if getattr(e, "code", "") == "insufficient_quota":
                raise
            retry_after = None
            if getattr(e, "response", None) is not None:
                retry_after = e.response.headers.get("retry-after")
            delay = float(retry_after) if retry_after else min(base * 2 ** attempt, cap)
            delay += random.uniform(0, 0.5)  # jitter
            time.sleep(delay)
        except (APITimeoutError, APIConnectionError, InternalServerError):
            time.sleep(min(base * 2 ** attempt, cap) + random.uniform(0, 0.5))
    raise RuntimeError("max retries exceeded")
```

## Respect Retry-After

When a 429/503 includes `retry-after` (seconds), wait at least that long. It overrides your computed backoff.

## Node version

```javascript
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function callWithBackoff(makeCall, { maxAttempts = 6, base = 1000, cap = 60000 } = {}) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await makeCall();
    } catch (e) {
      if (e?.code === "insufficient_quota") throw e;
      const retryable = e?.status === 429 || e?.status >= 500;
      if (!retryable) throw e;
      const ra = Number(e?.headers?.["retry-after"]);
      const delay = Number.isFinite(ra) ? ra * 1000 : Math.min(base * 2 ** attempt, cap);
      await sleep(delay + Math.random() * 500);
    }
  }
  throw new Error("max retries exceeded");
}
```

## Proactive throttling

Don't just react to 429s — stay under the limit:

- **Concurrency cap:** limit simultaneous in-flight requests (e.g. a semaphore of 5–10).
- **Token budgeting:** estimate prompt tokens (tiktoken) and pace to stay under TPM.
- **Queue + worker pool:** for bulk jobs, feed a fixed worker pool rather than firing all at once.

```python
import threading
sem = threading.Semaphore(5)  # max 5 concurrent
def guarded(make_call):
    with sem:
        return call_with_backoff(make_call)
```

## SDK auto-retries

Both SDKs retry transient errors with backoff by default (`max_retries`, ~2). For full control, set `max_retries=0` and use the code above. For bulk pipelines, the Batch API sidesteps RPM/TPM pressure entirely.

## Checklist

- [ ] Branch on `insufficient_quota` (don't retry)
- [ ] Exponential backoff + jitter
- [ ] Honor `retry-after`
- [ ] Cap concurrency
- [ ] Consider Batch API for bulk
- [ ] Request a tier increase if consistently throttled
