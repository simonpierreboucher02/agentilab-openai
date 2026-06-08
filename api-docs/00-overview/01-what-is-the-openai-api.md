---
title: What is the OpenAI API?
description: Overview of the OpenAI API — a hosted HTTP service exposing OpenAI's text, embedding, image, audio, and moderation models.
---

# What is the OpenAI API?

The **OpenAI API** is a cloud HTTP service that gives you programmatic access to OpenAI's models. You send a request (JSON over HTTPS, or via an official SDK) and receive a response. There is nothing to install on a server — OpenAI hosts and runs the models.

## Mental model

```mermaid
flowchart LR
    A[Your app / agent] -->|HTTPS + Bearer key| B[api.openai.com/v1]
    B --> C{Endpoint}
    C --> D[Chat / Responses<br/>text & tool use]
    C --> E[Embeddings<br/>vectors]
    C --> F[Images]
    C --> G[Audio TTS / STT]
    C --> H[Moderation]
    C --> I[Files / Fine-tune / Batch / Vector stores]
    D --> J[JSON response + usage]
    E --> J
```

## Core capabilities

| Capability | Endpoint | Typical use |
|------------|----------|-------------|
| Chat / text generation | `/chat/completions`, `/responses` | Chatbots, summarization, extraction, agents |
| Embeddings | `/embeddings` | Semantic search, RAG, clustering, classification |
| Image generation | `/images/generations` | Marketing assets, avatars, mockups |
| Speech synthesis (TTS) | `/audio/speech` | Voiceovers, accessibility |
| Transcription (STT) | `/audio/transcriptions` | Meeting notes, captions |
| Moderation (free) | `/moderations` | Safety filtering of user content |
| Custom models | `/fine_tuning/jobs`, `/files` | Domain-specialized behavior |
| Bulk async (50% off) | `/batches` | Large offline jobs |
| Retrieval | `/vector_stores` | Managed RAG / `file_search` |

## How it differs from ChatGPT

- **ChatGPT** is a consumer product (web/app) with its own subscription.
- **The API** is billed separately, per usage (tokens/images/minutes), and is meant to be embedded into your own software.
- An API key is **not** the same as a ChatGPT Plus subscription. You need API billing set up.

## Key properties

- **Stateless by default** — each chat request must include the full conversation history (the model has no memory between calls). The Responses API offers optional state via `previous_response_id`.
- **Token-based billing** — you pay for input + output tokens. Reasoning models also bill internal "reasoning tokens."
- **Streaming** — set `stream: true` to receive Server-Sent Events token-by-token.
- **Official SDKs** — Python (`pip install openai`) and Node (`npm i openai`) wrap the HTTP API with types, retries, and streaming helpers.

## Minimal example

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
r = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "What is the OpenAI API in one sentence?"}],
    max_tokens=60,
)
print(r.choices[0].message.content)
```

## Next steps

- `02-core-use-cases.md` — what people build with it.
- `03-api-design-and-auth.md` — request/response shape and auth.
- `05-chat-vs-responses-api.md` — which text API to choose.

> Official reference: https://platform.openai.com/docs/api-reference
