---
title: Models & Pricing Notes
description: The verified model list with pricing/limit caveats that require confirmation against official sources.
---

# Models & Pricing Notes

> Prices, context windows, and rate limits change frequently and vary by tier/region. The model **names** below are verified available; **all numeric values must be confirmed**.
>
> Verification needed: confirm everything numeric at https://openai.com/api/pricing and https://platform.openai.com/docs/models

## Text / chat models

| Model | Type | Use |
|-------|------|-----|
| `gpt-5` | Flagship chat | Highest quality |
| `gpt-5-chat-latest` | Flagship chat (alias) | Latest GPT‑5 chat |
| `gpt-5-codex` | Coding | Agentic coding |
| `gpt-4.1` | Balanced | General workhorse |
| `gpt-4.1-mini` | Cheap | High volume |
| `gpt-4.1-nano` | Cheapest | Very high volume |
| `gpt-4o` | Balanced multimodal | Text+vision+audio in |
| `gpt-4o-mini` | Cheap multimodal | Recommended default |
| `o3` | Reasoning | Hard logic/math |
| `o4-mini` | Reasoning (cheap) | Cheaper reasoning |

## Embedding models

| Model | Dimensions |
|-------|-----------|
| `text-embedding-3-small` | 1536 (cheap default) |
| `text-embedding-3-large` | 3072 |
| `text-embedding-ada-002` | 1536 (legacy) |

## Image models

| Model | Notes |
|-------|-------|
| `gpt-image-1` | Latest image generation/edit |
| `dall-e-3` | Prior generation |

## Audio models

| Model | Direction |
|-------|-----------|
| `tts-1`, `tts-1-hd`, `gpt-4o-mini-tts` | Text → speech |
| `whisper-1`, `gpt-4o-transcribe` | Speech → text |

## Moderation

| Model | Notes |
|-------|-------|
| `omni-moderation-latest` | Free safety classification |

## Pricing concepts (confirm values)

- **Chat/Responses:** priced per 1M input tokens and per 1M output tokens (output usually pricier). Reasoning tokens billed as output.
- **Cached input:** discounted via prompt caching on supported models.
- **Embeddings:** per 1M input tokens (cheap).
- **Images:** per image (varies by size/quality).
- **Audio TTS:** per character/generation; **STT:** per minute/token.
- **Batch API:** ~50% of synchronous price.
- **Moderation:** free.

> Verification needed: all per-token / per-image / per-minute rates and the batch discount percentage.

## Choosing a model (rules of thumb)

| Scenario | Pick |
|----------|------|
| Cheap high-volume chat/extraction | `gpt-4o-mini` / `gpt-4.1-nano` |
| General production | `gpt-4.1` / `gpt-4o` |
| Best quality | `gpt-5` |
| Multi-step reasoning | `o3` / `o4-mini` |
| Agentic coding | `gpt-5-codex` |
| Embeddings | `text-embedding-3-small` (→ `-large` for recall) |

## Stability tip

Pin a **snapshot** (e.g. `gpt-4o-mini-2024-07-18`) in production so model updates don't silently change behavior. Aliases like `gpt-5-chat-latest` always move forward.

> Verification needed: confirm exact context windows per model at https://platform.openai.com/docs/models
