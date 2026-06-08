---
title: Cost Control
description: Reduce OpenAI spend with model tiers, output caps, the Batch API, caching, and prompt caching.
---

# Cost Control

You pay per token (and per image/minute). Small habits compound into large savings.

## 1. Pick the cheapest model that passes eval

```mermaid
flowchart LR
    A[Start: gpt-4o-mini / gpt-4.1-nano] --> B{Quality ok?}
    B -->|yes| C[Ship cheap]
    B -->|no| D[gpt-4.1 / gpt-4o] --> E{ok?}
    E -->|yes| C
    E -->|no| F[gpt-5 / reasoning]
```

Don't default to the biggest model. Most extraction/classification/summarization runs fine on `gpt-4o-mini`.

## 2. Always cap output tokens

```python
client.chat.completions.create(
    model="gpt-4o-mini",
    messages=msgs,
    max_tokens=300,   # hard ceiling on the priciest part: output
)
```

Output tokens are billed (often at a higher rate than input). For reasoning models, budget for hidden reasoning tokens via `max_completion_tokens`.

## 3. Use the Batch API (~50% off)

Non-interactive work (bulk classification, embeddings, evals, backfills) belongs in `/batches` at roughly half the price, completed within the window (e.g. 24h). See `02-api-reference/08-files-finetuning-batch.md`.

## 4. Prompt caching

On supported models, a repeated long prefix (system prompt, few-shot examples, large context) is automatically cached and billed cheaper on subsequent calls. To benefit:

- Keep the **stable** content at the **start** of the prompt.
- Put the variable user content at the end.
- Reuse the exact same prefix across requests.

> Verification needed: confirm prompt-caching eligibility, discount, and TTL at https://platform.openai.com/docs/guides/prompt-caching

## 5. Cache results in your app

- **Embeddings:** key by content hash; never re-embed unchanged text.
- **Deterministic prompts:** cache responses (use `seed` + `temperature=0` for stability) and serve from cache on identical inputs.

```python
import hashlib, json

cache = {}
def cached_chat(messages, **kw):
    key = hashlib.sha256(json.dumps([messages, kw], sort_keys=True, default=str).encode()).hexdigest()
    if key in cache:
        return cache[key]
    r = client.chat.completions.create(model="gpt-4o-mini", messages=messages,
                                       max_tokens=200, temperature=0, **kw)
    out = r.choices[0].message.content
    cache[key] = out
    return out
```

## 6. Trim context

Conversations grow unbounded. Summarize old turns, drop irrelevant history, and retrieve only the chunks you need (small `k`). Every token you resend is billed again.

## 7. Avoid waste

| Waste | Fix |
|-------|-----|
| `n > 1` | Generate one completion |
| Re-embedding | Cache by hash |
| Huge histories | Summarize / window |
| Big retrieval `k` | Lower k, rerank |
| Verbose outputs | Lower `max_tokens`, ask for brevity |
| Polling tight loops | Backoff on batch/job status |

## 8. Monitor

Log the `usage` object on every call; aggregate by feature/user. Set **budget alerts** and **usage limits** in the dashboard. Use project-scoped keys to attribute spend.

## Quick checklist

- [ ] Cheapest viable model
- [ ] `max_tokens` set everywhere
- [ ] Batch API for bulk jobs
- [ ] Stable prefix for prompt caching
- [ ] Embeddings + responses cached
- [ ] Context trimmed/summarized
- [ ] Usage logged + budget alerts on
