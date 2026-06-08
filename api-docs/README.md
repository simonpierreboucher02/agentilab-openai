---
title: OpenAI API Documentation
description: Complete, runnable documentation for the OpenAI API in AgentiLab — chat, Responses API, embeddings, images, audio, moderation, files, fine-tuning, batch, vector stores, and models.
featured: true
---

# OpenAI API — AgentiLab Documentation

A complete, practical reference for building with the **OpenAI API**. Every example is runnable, reads your API key from the environment (never hardcoded), and emphasizes **cost control** and **production-grade error handling**.

> Official reference: https://platform.openai.com/docs/api-reference

---

## What is the OpenAI API?

The OpenAI API is a hosted HTTP service that exposes OpenAI's models for:

- **Text & chat** — chat completions and the unified Responses API (GPT‑5, GPT‑4.1, GPT‑4o, reasoning models o3 / o4‑mini).
- **Embeddings** — vector representations for search and RAG (`text-embedding-3-small` / `-large`).
- **Images** — generation and editing (`gpt-image-1`, `dall-e-3`).
- **Audio** — text‑to‑speech, transcription, and translation (`tts-1`, `whisper-1`, `gpt-4o-transcribe`).
- **Moderation** — free content safety classification (`omni-moderation-latest`).
- **Files, fine-tuning, batch, and vector stores** — supporting infrastructure for custom models, async bulk jobs, and retrieval.

You send JSON over HTTPS (or use an official SDK) and receive JSON responses (audio endpoints return binary).

---

## Quickstart

### Python SDK

```bash
pip install openai
export OPENAI_API_KEY="sk-..."
```

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

resp = client.chat.completions.create(
    model="gpt-4o-mini",          # cheap, capable default
    messages=[{"role": "user", "content": "Say hello in one sentence."}],
    max_tokens=50,                 # cost control: always cap output
)
print(resp.choices[0].message.content)
print("Tokens used:", resp.usage.total_tokens)
```

### Node SDK

```bash
npm install openai
export OPENAI_API_KEY="sk-..."
```

```javascript
import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const resp = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Say hello in one sentence." }],
  max_tokens: 50,
});
console.log(resp.choices[0].message.content);
```

### curl

```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-4o-mini",
    "messages": [{"role": "user", "content": "Say hello in one sentence."}],
    "max_tokens": 50
  }'
```

---

## Authentication

All requests use a **Bearer token**:

```
Authorization: Bearer <OPENAI_API_KEY>
Content-Type: application/json
```

Optional scoping headers for org/project billing and access control:

```
OpenAI-Organization: org_xxxxxxxx
OpenAI-Project: proj_xxxxxxxx
```

**Base URL:** `https://api.openai.com/v1`

Never embed a key in frontend code or commit it to git. Use environment variables and a backend proxy (see `05-production-patterns/04-security-and-keys.md`).

---

## Model overview

| Family | Examples | Best for |
|--------|----------|----------|
| Flagship chat | `gpt-5`, `gpt-5-chat-latest` | Hardest tasks, best quality |
| Coding | `gpt-5-codex` | Agentic coding |
| Balanced | `gpt-4.1`, `gpt-4o` | General production workloads |
| Cheap/fast | `gpt-4.1-mini`, `gpt-4.1-nano`, `gpt-4o-mini` | High volume, low cost |
| Reasoning | `o3`, `o4-mini` | Multi-step math, logic, planning |
| Embeddings | `text-embedding-3-small` (1536), `text-embedding-3-large` (3072), `text-embedding-ada-002` | Search, RAG |
| Images | `gpt-image-1`, `dall-e-3` | Image generation/editing |
| Audio (TTS) | `tts-1`, `tts-1-hd`, `gpt-4o-mini-tts` | Speech synthesis |
| Audio (STT) | `whisper-1`, `gpt-4o-transcribe` | Transcription/translation |
| Moderation | `omni-moderation-latest` | Free safety classification |

Cheap defaults used throughout these docs: **`gpt-4o-mini`** + **`text-embedding-3-small`**.

> Verification needed: confirm exact context windows and prices with https://platform.openai.com/docs/models and https://openai.com/api/pricing

---

## Cost note

You pay **per token** (input + output), per image, per minute of audio, or per request depending on endpoint. To control spend:

- Always set `max_tokens` / `max_output_tokens`.
- Prefer cheaper models (`gpt-4o-mini`, `gpt-4.1-mini`).
- Use the **Batch API** (`/batches`) for ~50% off async work.
- Reuse embeddings; don't re-embed unchanged text.
- Moderation (`/moderations`) is **free** — use it liberally.

See `05-production-patterns/01-cost-control.md`.

---

## Folder map

```
openai/api-docs/
├── README.md                         ← you are here (FEATURED)
├── 00-overview/
│   ├── 01-what-is-the-openai-api.md
│   ├── 02-core-use-cases.md
│   ├── 03-api-design-and-auth.md
│   ├── 04-models-overview.md
│   └── 05-chat-vs-responses-api.md
├── 01-getting-started/
│   ├── 01-create-account-and-api-key.md
│   ├── 02-authentication.md
│   ├── 03-first-request.md
│   ├── 04-environment-variables.md
│   └── 05-rate-limits-and-cost.md
├── 02-api-reference/
│   ├── 01-chat-completions.md         (FEATURED)
│   ├── 02-responses-api.md
│   ├── 03-embeddings.md               (FEATURED)
│   ├── 04-images.md
│   ├── 05-audio.md
│   ├── 06-moderations.md
│   ├── 07-models.md
│   ├── 08-files-finetuning-batch.md
│   ├── 09-vector-stores.md
│   ├── 10-errors-and-rate-limits.md
│   └── 11-all-endpoints.md
├── 03-code-examples/
│   ├── 01-curl-examples.md
│   ├── 02-python-examples.md
│   ├── 03-javascript-examples.md
│   ├── 04-typescript-examples.md
│   ├── 05-node-express-backend.md
│   └── 06-react-frontend-example.md
├── 04-agent-integrations/
│   ├── 01-llm-as-agent-tool.md
│   ├── 02-function-tool-calling.md
│   ├── 03-anthropic-comparison.md
│   ├── 04-mcp-server-integration.md
│   └── 05-rag-with-embeddings.md
├── 05-production-patterns/
│   ├── 01-cost-control.md
│   ├── 02-rate-limits-and-retries.md
│   ├── 03-streaming.md
│   ├── 04-security-and-keys.md
│   └── 05-reliability.md
├── 06-recipes/
│   ├── 01-simple-chatbot.md
│   ├── 02-rag-pipeline.md
│   ├── 03-structured-data-extraction.md
│   ├── 04-image-generation.md
│   ├── 05-transcription.md
│   └── 06-batch-processing.md
└── 07-reference/
    ├── 01-glossary.md
    ├── 02-faq.md
    ├── 03-troubleshooting.md
    ├── 04-models-and-pricing-notes.md
    └── 05-links-and-resources.md
```

---

## Agent fetch note (AgentiLab)

These docs are agent-friendly. In AgentiLab you can:

- **`/fetch`** any of these markdown files into an agent's context on demand.
- Run **`install.sh`** to set up the bundled OpenAI MCP server (see `04-agent-integrations/04-mcp-server-integration.md`).
- Use the **prebuilt** MCP server binary so agents can call `openai_chat`, `openai_responses`, `openai_embeddings`, `openai_image_generate`, `openai_moderations`, `openai_models`, and `openai_request` without local builds.

Set `OPENAI_API_KEY` in the MCP server config; never pass the key inline.

---

## Disclaimer

This documentation is maintained by AgentiLab and is **not** an official OpenAI product. Model availability, parameters, context windows, rate limits, and prices change frequently. Always confirm details against the official reference: https://platform.openai.com/docs/api-reference

Items marked **"Verification needed"** are time-sensitive and should be confirmed before relying on them.
