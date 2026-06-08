---
title: Rate Limits & Cost
description: Understand RPM/TPM rate limits, usage tiers, and how to control OpenAI API spend.
---

# Rate Limits & Cost

## How you are billed

| Endpoint type | Billing unit |
|---------------|--------------|
| Chat / Responses | Input + output tokens (reasoning models also bill hidden reasoning tokens) |
| Embeddings | Input tokens |
| Images | Per image (size/quality dependent) |
| Audio TTS | Per character / per generation |
| Audio STT | Per minute / per token |
| Moderation | **Free** |
| Batch | ~50% of synchronous price |

Every JSON response includes a `usage` object — log it.

## Rate limits: RPM and TPM

| Limit | Meaning |
|-------|---------|
| RPM | Requests per minute |
| TPM | Tokens per minute |
| RPD / IPM | Requests per day / images per minute (some endpoints) |

Limits are **per model** and scale with your **usage tier** (higher cumulative spend → higher tier → higher limits).

> Verification needed: exact RPM/TPM per tier and model at https://platform.openai.com/docs/guides/rate-limits

When you exceed a limit you get **429**. Check response headers:

```
x-ratelimit-limit-requests
x-ratelimit-remaining-requests
x-ratelimit-limit-tokens
x-ratelimit-remaining-tokens
retry-after
```

Respect `retry-after` and back off exponentially. See `05-production-patterns/02-rate-limits-and-retries.md`.

## Distinguish 429 causes

| Signal | Cause | Fix |
|--------|-------|-----|
| `rate_limit_exceeded` | Too many requests/tokens per minute | Back off, batch, raise tier |
| `insufficient_quota` | No credits / billing not set | Add credits — backoff won't help |

## Cost control checklist

- **Cap output:** set `max_tokens` / `max_output_tokens` everywhere.
- **Cheap model first:** `gpt-4o-mini`, escalate only when eval demands it.
- **Batch API:** `/batches` for ~50% off non-urgent work.
- **Prompt caching:** repeated long prefixes are auto-cached (cheaper) on supported models.
- **Trim context:** don't resend giant histories; summarize old turns.
- **Reuse embeddings:** never re-embed unchanged text.
- **Stream + early stop:** stop generation when you have enough.
- **Set budget alerts** in the dashboard.

## Estimating tokens

Roughly **~4 characters ≈ 1 token** (English). Use `tiktoken` (Python) for exact counts before sending large prompts.

```python
import tiktoken
enc = tiktoken.get_encoding("cl100k_base")
print(len(enc.encode("How many tokens is this?")))
```

> Verification needed: confirm current per-model token prices at https://openai.com/api/pricing

See `05-production-patterns/01-cost-control.md` for the full playbook.
