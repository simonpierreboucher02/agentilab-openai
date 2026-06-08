---
title: Reliability
description: Timeouts, idempotency, fallbacks, and graceful degradation for OpenAI-backed services.
---

# Reliability

LLM calls are network calls to a third party. Design for latency, transient failures, and partial outages.

## Timeouts

Always set a timeout so a hung request doesn't block your service.

```python
from openai import OpenAI
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"], timeout=30)  # seconds
```

```javascript
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 30000 });
```

Pick timeouts based on expected output length and whether you stream. Streaming responses can run longer; budget accordingly.

## Idempotency

Retries can double-charge or duplicate side effects. The SDKs send an `Idempotency-Key` on retries automatically. For raw HTTP, supply your own so a retried POST is treated as one:

```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 7f3b...uuid" \
  -d '{...}'
```

In your own app, make request handlers idempotent (dedupe by a client-supplied request id) so user retries don't re-trigger work.

## Fallbacks

```mermaid
flowchart TD
    A[Call primary model] --> B{Success?}
    B -->|yes| C[Return]
    B -->|429/5xx after retries| D[Fallback model or provider]
    D --> E{Success?}
    E -->|yes| C
    E -->|no| F[Cached / degraded response]
```

Strategies:

- **Model fallback:** `gpt-4.1` → `gpt-4o-mini` on overload.
- **Provider fallback:** route to another provider (see `04-agent-integrations/03-anthropic-comparison.md`).
- **Cached/canned response:** serve a cached or static answer when all calls fail.
- **Graceful message:** tell the user it's temporarily unavailable rather than hanging.

```python
def chat_with_fallback(messages):
    for model in ("gpt-4.1", "gpt-4o-mini"):
        try:
            return call_with_backoff(lambda: client.chat.completions.create(
                model=model, messages=messages, max_tokens=300))
        except Exception as e:
            print(f"{model} failed: {e}")
    raise RuntimeError("all models failed")
```

## Circuit breaker

If OpenAI is erroring repeatedly, stop hammering it for a cooldown period and serve a degraded path. This protects both your latency and your bill.

```python
import time
class Breaker:
    def __init__(self, threshold=5, cooldown=30):
        self.fails = 0; self.threshold = threshold
        self.cooldown = cooldown; self.open_until = 0
    def allow(self):
        return time.time() >= self.open_until
    def record(self, ok):
        if ok:
            self.fails = 0
        else:
            self.fails += 1
            if self.fails >= self.threshold:
                self.open_until = time.time() + self.cooldown
```

## Health & monitoring

- Track latency, error rate, and `usage` per endpoint.
- Alert on 429/5xx spikes and budget thresholds.
- Watch OpenAI status: https://status.openai.com
- Pin model snapshots (e.g. `gpt-4o-mini-2024-07-18`) so behavior doesn't shift unexpectedly.

## Reliability checklist

- [ ] Timeouts on every call
- [ ] Retry with backoff on 429/5xx
- [ ] Idempotency for retried writes
- [ ] Model/provider fallback
- [ ] Circuit breaker + cooldown
- [ ] Degraded UX path (no hangs)
- [ ] Pinned model snapshots
- [ ] Monitoring + status page subscription
