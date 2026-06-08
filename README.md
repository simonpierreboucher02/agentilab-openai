<div align="center">

# OpenAI

### OpenAI's API platform: chat & the unified Responses API (GPT-5, GPT-4.1, GPT-4o, o-series reasoning models), text embeddings, image generation (gpt-image-1), audio (TTS, transcription/Whisper), moderation, files, fine-tuning, batch, and vector stores.

![Provider](https://img.shields.io/badge/provider-OpenAI-6E56CF)
![Docs](https://img.shields.io/badge/docs-49_pages-blue)
![MCP tools](https://img.shields.io/badge/MCP_tools-7-22C55E)
![Skill](https://img.shields.io/badge/skill-3_recipes-F97316)
![API docs](https://img.shields.io/badge/API-✓-success)
![MCP server](https://img.shields.io/badge/MCP-✓-success)
![Agent skill](https://img.shields.io/badge/Skill-✓-success)

</div>

---

> **Author:** [Simon-Pierre Boucher](https://github.com/simonpierreboucher02) · spbou4@icloud.com
> Part of the **[AgentiLab](https://www.agentilab.ai)** provider knowledge base.

**Categories:** AI Model Providers · Embeddings · Image Generation · Audio and Speech

**Tags:** `llm` `gpt` `chat` `responses` `embeddings` `images` `audio` `moderation` `agents`

This repository bundles everything an AI agent (or a developer) needs to use the
**OpenAI** API: human-readable **documentation**, a ready-to-run **MCP server**, and a
packaged **agent skill**.

## 📊 At a glance

| Asset | Contents |
|-------|----------|
| 📚 **API docs** | 49 markdown pages |
| 🔌 **MCP server** | 7 tools · 31 TypeScript files |
| 🧠 **Agent skill** | 3 recipes · 2 prompts |
| 🗂️ **Total files** | 110 |
| 🔑 **Env vars** | `OPENAI_API_KEY` |
| 🛡️ **Auth** | Bearer token (Authorization header). Optional OpenAI-Organization / OpenAI-Project headers. |
| 💳 **Pricing** | Usage-based, billed per token / per request by model |

## 📦 What's inside

### 📚 `api-docs/` — Documentation
Structured, example-rich docs covering overview, getting started, the full API
reference, code examples, agent integrations, production patterns and recipes.
Start at [`api-docs/README.md`](api-docs/README.md).

### 🔌 `mcp/` — Model Context Protocol server
A typed MCP server exposing OpenAI as agent tools:

`openai_chat` · `openai_responses` · `openai_embeddings` · `openai_image_generate` · `openai_moderations` · `openai_models` · `openai_request`

Install, configuration and a tools reference live in
[`mcp/README.md`](mcp/README.md) and [`mcp/docs/`](mcp/docs).
Drop-in client config: [`mcp/examples/claude-desktop-config.json`](mcp/examples/claude-desktop-config.json).

### 🧠 `skill/` — Agent skill
A portable skill (recipes, prompts, reference and evaluation tests) that teaches
an agent how to use OpenAI effectively. See [`skill/SKILL.md`](skill/SKILL.md).

## 🚀 Quick start (MCP server)

```bash
cd mcp/server
npm install
cp .env.example .env        # set OPENAI_API_KEY
npm run build && npm start
```

Then point any MCP client (e.g. Claude Desktop) at the server using the example config.

## 🔗 Links

- 🌐 Website: https://openai.com
- 📖 Official docs: https://platform.openai.com/docs/api-reference
- 🧪 AgentiLab: https://www.agentilab.ai

## 👤 Author

**Simon-Pierre Boucher**
GitHub: [@simonpierreboucher02](https://github.com/simonpierreboucher02) · Email: spbou4@icloud.com
