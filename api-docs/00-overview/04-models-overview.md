---
title: Models Overview
description: OpenAI model families, context windows, cost/quality tiers, reasoning vs chat models, and when to use which.
---

# Models Overview

OpenAI offers several model families. This page helps you pick. Exact prices, context windows, and availability change often — confirm against the official sources.

> Verification needed: confirm prices, context windows, and availability with https://platform.openai.com/docs/models and https://openai.com/api/pricing

## Families

### Flagship chat
| Model | Notes |
|-------|-------|
| `gpt-5` | Highest quality general model |
| `gpt-5-chat-latest` | Always points to the latest GPT‑5 chat variant |
| `gpt-5-codex` | Optimized for agentic coding |

### Balanced / general
| Model | Notes |
|-------|-------|
| `gpt-4.1` | Strong general workhorse |
| `gpt-4o` | Multimodal (text+vision+audio inputs) |

### Cheap / fast
| Model | Notes |
|-------|-------|
| `gpt-4.1-mini` | Cheaper 4.1 |
| `gpt-4.1-nano` | Cheapest, fastest |
| `gpt-4o-mini` | Cheap multimodal default — recommended starting point |

### Reasoning
| Model | Notes |
|-------|-------|
| `o3` | Deep multi-step reasoning |
| `o4-mini` | Cheaper reasoning |

Reasoning models think internally before answering and **bill reasoning tokens** (output-priced) you don't see. Use `max_completion_tokens` (not `max_tokens`) and avoid `temperature` tuning on these.

### Embeddings
| Model | Dimensions |
|-------|-----------|
| `text-embedding-3-small` | 1536 (cheap default) |
| `text-embedding-3-large` | 3072 |
| `text-embedding-ada-002` | 1536 (legacy) |

### Images
| Model | Notes |
|-------|-------|
| `gpt-image-1` | Latest image model |
| `dall-e-3` | Prior generation |

### Audio
| Model | Direction |
|-------|-----------|
| `tts-1`, `tts-1-hd`, `gpt-4o-mini-tts` | Text → speech |
| `whisper-1`, `gpt-4o-transcribe` | Speech → text |

### Moderation
| Model | Notes |
|-------|-------|
| `omni-moderation-latest` | Free safety classification |

## Cost / quality tiers (relative)

```mermaid
flowchart TB
    subgraph Quality
      A[gpt-5 / o3] --> B[gpt-4.1 / gpt-4o] --> C[gpt-4.1-mini / gpt-4o-mini] --> D[gpt-4.1-nano]
    end
```

Move down for cost, up for quality. Start cheap, escalate only where eval shows you need it.

## Reasoning vs chat

| | Chat models | Reasoning models |
|---|------------|------------------|
| Examples | `gpt-4o`, `gpt-4.1`, `gpt-5-chat-latest` | `o3`, `o4-mini` |
| Strength | Speed, instruction following, chat | Hard logic, math, planning |
| Output cap param | `max_tokens` / `max_completion_tokens` | `max_completion_tokens` |
| `temperature` | Useful | Generally ignored/discouraged |
| Hidden cost | none | reasoning tokens (billed) |

## When to use which

- **High-volume, simple** (classify, extract, short chat) → `gpt-4o-mini` / `gpt-4.1-nano`.
- **General production chat/RAG** → `gpt-4.1` / `gpt-4o`.
- **Hardest tasks / best quality** → `gpt-5`.
- **Multi-step reasoning, math, code planning** → `o3` / `o4-mini`.
- **Agentic coding** → `gpt-5-codex`.
- **Search / RAG vectors** → `text-embedding-3-small` (upgrade to `-large` if recall is poor).

See `07-reference/04-models-and-pricing-notes.md` for the full list and pricing caveats.
