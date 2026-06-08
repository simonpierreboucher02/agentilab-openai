---
title: OpenAI MCP Server
description: Model Context Protocol server exposing the full OpenAI API (chat, responses, embeddings, images, moderation, models, and a generic passthrough) over stdio.
featured: true
---

# OpenAI MCP Server

> **FEATURED** — This is the primary entry point for the OpenAI MCP integration in AgentiLab.

The OpenAI MCP server is a runnable TypeScript [Model Context Protocol](https://modelcontextprotocol.io) server that exposes the **OpenAI API** to any MCP-compatible client (Claude Desktop, Claude Code, custom agents). It speaks **stdio** and wraps 7 tools that together provide **full coverage** of the OpenAI REST API.

> ⚠️ **COST WARNING.** Every call routed through this server (except `openai_moderations`, which is free) is a **billed, paid request** against your OpenAI account. There is no free tier for chat, responses, embeddings, or image generation. Always set `max_tokens` / `max_output_tokens`, pick the cheapest model that satisfies the task, and inspect the returned `usage` block. See [Cost awareness](#cost-awareness).

---

## What it does

- Sends chat and "responses" (the newer unified API) requests to OpenAI models such as `gpt-5`, `gpt-4.1`, `gpt-4o`, `gpt-4o-mini`, and the reasoning models `o3` / `o4-mini`.
- Generates text embeddings for RAG and semantic search (`text-embedding-3-small` / `-large`).
- Generates images (`gpt-image-1`).
- Runs free content **moderation** before/after model calls.
- Lists / inspects available models.
- Provides a **generic passthrough** (`openai_request`) to reach *any* OpenAI endpoint not covered by a dedicated tool (audio speech/transcription, files, fine-tuning, batches, vector stores, etc.).

All requests use base URL `https://api.openai.com/v1` and authenticate with `Authorization: Bearer <OPENAI_API_KEY>`. Optional `OpenAI-Organization` and `OpenAI-Project` headers are supported.

---

## MCP vs. Skill

This repository ships **two complementary things**. Use both.

| Aspect | MCP server (this doc) | Agent skill ([`../skill/SKILL.md`](../skill/SKILL.md)) |
|--------|------------------------|--------------------------------------------------------|
| What it is | An executable process that performs OpenAI API calls | Written guidance that teaches an agent *how* to use the tools well |
| Form | TypeScript server over stdio | Markdown instructions + recipes + prompts |
| Provides | The 7 callable tools | Model selection, cost control, error handling, safety rules |
| Runtime cost | Makes the real (billed) calls | None — it is documentation |
| When you need it | Always, to actually call OpenAI | Always, so the agent calls OpenAI correctly and cheaply |

**Rule of thumb:** the MCP server is the *hands*; the skill is the *judgment*.

---

## The 7 tools

| # | Tool | Maps to | Purpose | Billed? |
|---|------|---------|---------|---------|
| 1 | `openai_chat` | `POST /chat/completions` | Classic chat completion | Yes |
| 2 | `openai_responses` | `POST /responses` | Newer unified API (tools, structured output, reasoning) | Yes |
| 3 | `openai_embeddings` | `POST /embeddings` | Vector embeddings for RAG/search | Yes |
| 4 | `openai_image_generate` | `POST /images/generations` | Image generation (`gpt-image-1`) | Yes |
| 5 | `openai_moderations` | `POST /moderations` | Content safety classification | **Free** |
| 6 | `openai_models` | `GET /models` or `/models/{id}` | List / inspect models | Free |
| 7 | `openai_request` | **any** endpoint | Generic passthrough (audio, files, batches, fine-tuning, vector stores, …) | Depends on endpoint |

Full schemas, I/O examples, and errors: [`docs/03-tools-reference.md`](docs/03-tools-reference.md).

---

## Installation

> **NO `git clone`.** Install directly from AgentiLab via `curl`.

### Option A — Prebuilt single-file bundle (Node only, fastest)

```bash
curl -fsSL https://www.agentilab.ai/prebuilt/openai.mjs -o openai.mjs
node openai.mjs
```

### Option B — From source (build script)

```bash
curl -fsSL https://www.agentilab.ai/fetch/openai/install.sh | bash
```

The source installer fetches the project, installs dependencies, and builds `dist/index.js`.

Full details: [`docs/01-installation.md`](docs/01-installation.md).

---

## Environment variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | **Yes** | — | Your secret API key (`sk-...`). Never commit it. |
| `OPENAI_API_BASE_URL` | No | `https://api.openai.com/v1` | Override for proxies / Azure-style gateways. |
| `OPENAI_ORG` | No | — | Sent as `OpenAI-Organization` header. |
| `OPENAI_PROJECT` | No | — | Sent as `OpenAI-Project` header. |
| `OPENAI_TIMEOUT_MS` | No | `60000` | Per-request timeout (ms). |
| `OPENAI_MAX_RETRIES` | No | `3` | Retries on `429` / `5xx` with backoff. |
| `LOG_LEVEL` | No | `info` | `debug` \| `info` \| `warn` \| `error`. |

More: [`docs/02-configuration.md`](docs/02-configuration.md).

---

## Claude Desktop configuration

Add to your `claude_desktop_config.json` (a ready copy lives in [`examples/claude-desktop-config.json`](examples/claude-desktop-config.json)):

```json
{
  "mcpServers": {
    "openai": {
      "command": "node",
      "args": ["dist/index.js"],
      "env": {
        "OPENAI_API_KEY": "your_api_key_here"
      }
    }
  }
}
```

Replace `your_api_key_here` with your real key, or — better — set it in the environment and reference it from a secrets manager. If you installed the prebuilt bundle, set `args` to the path of `openai.mjs`.

---

## Example tool calls

### Chat

```json
{
  "tool": "openai_chat",
  "arguments": {
    "model": "gpt-4o-mini",
    "messages": [
      { "role": "system", "content": "You are concise." },
      { "role": "user", "content": "Name three primary colors." }
    ],
    "max_tokens": 50
  }
}
```

Output (abridged):

```json
{
  "id": "chatcmpl-abc123",
  "model": "gpt-4o-mini-2024-07-18",
  "choices": [
    { "message": { "role": "assistant", "content": "Red, blue, and yellow." }, "finish_reason": "stop" }
  ],
  "usage": { "prompt_tokens": 22, "completion_tokens": 6, "total_tokens": 28 }
}
```

### Embeddings

```json
{
  "tool": "openai_embeddings",
  "arguments": { "model": "text-embedding-3-small", "input": "hello world" }
}
```

```json
{
  "data": [{ "embedding": [0.0123, -0.0456, "...1536 floats..."] }],
  "usage": { "prompt_tokens": 2, "total_tokens": 2 }
}
```

More examples: [`examples/chat-example.md`](examples/chat-example.md), [`examples/embeddings-example.md`](examples/embeddings-example.md), [`examples/generic-endpoint-example.md`](examples/generic-endpoint-example.md).

---

## Cost awareness

- **Every chat / responses / embeddings / image call is billed.** Pricing is per token (text) or per image.
- Always pass `max_tokens` (chat) or `max_output_tokens` (responses) to cap spend.
- Prefer cheap defaults: **`gpt-4o-mini`** for chat, **`text-embedding-3-small`** for embeddings.
- Use `nano` / `mini` tiers unless quality demands more. Reserve `o3` / `gpt-5` for hard tasks.
- Batch embedding inputs (send an array) to reduce overhead.
- Read the `usage` block on every response and surface token counts to the user.
- Never put paid calls in an uncontrolled loop.

See [`docs/06-agent-usage.md`](docs/06-agent-usage.md) for a decision flow.

---

## Security

- The API key is read **only** from the environment (`OPENAI_API_KEY`). It is never accepted as a tool argument and never returned in a tool result.
- The server **redacts** any `Bearer ...` token and `sk-...` key strings from logs and error messages.
- The `Authorization` header is **never logged**.
- Treat model output and moderation results as untrusted; do not execute returned content blindly.

Details: [`docs/04-security.md`](docs/04-security.md).

---

## Troubleshooting (quick)

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `401 invalid_api_key` | Missing/wrong `OPENAI_API_KEY` | Set a valid key; **do not retry** |
| `429` rate / quota | Too many requests or no credit | Back off; check billing/quota |
| `model_not_found` / `404` | Typo or no access | Verify with `openai_models` |
| `context_length_exceeded` | Prompt too long | Trim input / use larger-context model |
| Huge image payload | `b64_json` is large | Prefer `url`, or save to disk |

Full guide: [`docs/08-troubleshooting.md`](docs/08-troubleshooting.md).

> Verification needed: confirm exact model names, pricing, and parameters with <https://platform.openai.com/docs/api-reference>.
