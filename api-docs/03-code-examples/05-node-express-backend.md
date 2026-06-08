---
title: Node Express Backend (Proxy)
description: A production-style Express proxy that hides your OpenAI key, validates input, rate-limits, and passes streaming through.
---

# Node Express Backend (Proxy)

Never call OpenAI directly from a browser — the key would be exposed. Put a thin backend in front. This proxy:

- Keeps `OPENAI_API_KEY` server-side.
- Validates input.
- Rate-limits per IP.
- Runs free moderation on input.
- Passes streaming responses through (SSE).

```mermaid
flowchart LR
    A[Browser/React] -->|POST /api/chat| B[Express proxy]
    B -->|key from env| C[OpenAI API]
    C -->|SSE tokens| B -->|SSE tokens| A
```

## Setup

```bash
npm init -y
npm install express openai express-rate-limit cors
# package.json: add  "type": "module"
export OPENAI_API_KEY="sk-..."
```

## server.js

```javascript
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || "*" }));

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Rate limit: 30 requests / minute / IP
app.use("/api/", rateLimit({ windowMs: 60_000, max: 30 }));

const MAX_CHARS = 4000;

function validate(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return "messages required";
  for (const m of messages) {
    if (!m || typeof m.content !== "string") return "each message needs string content";
    if (!["system", "user", "assistant"].includes(m.role)) return "invalid role";
    if (m.content.length > MAX_CHARS) return "message too long";
  }
  return null;
}

// Non-streaming chat
app.post("/api/chat", async (req, res) => {
  const { messages } = req.body ?? {};
  const err = validate(messages);
  if (err) return res.status(400).json({ error: err });

  // Free moderation on latest user message
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (lastUser) {
    const mod = await client.moderations.create({
      model: "omni-moderation-latest", input: lastUser.content,
    });
    if (mod.results[0].flagged) {
      return res.status(400).json({ error: "Input violates content policy" });
    }
  }

  try {
    const r = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      max_tokens: 500, // cost control
    });
    res.json({
      content: r.choices[0].message.content,
      usage: r.usage,
    });
  } catch (e) {
    const status = e?.status ?? 500;
    res.status(status).json({ error: e?.message ?? "server error" });
  }
});

// Streaming chat (SSE passthrough)
app.post("/api/chat/stream", async (req, res) => {
  const { messages } = req.body ?? {};
  const err = validate(messages);
  if (err) return res.status(400).json({ error: err });

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      stream: true,
      max_tokens: 500,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) res.write(`data: ${JSON.stringify({ delta })}\n\n`);
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (e) {
    res.write(`data: ${JSON.stringify({ error: e?.message })}\n\n`);
    res.end();
  }
});

app.get("/health", (_req, res) => res.json({ ok: true }));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`proxy on :${port}`));
```

## Test it

```bash
node server.js

curl http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Hello"}]}'
```

## Production hardening

- **Auth:** require your own user token on `/api/*` (JWT/session), not just CORS.
- **Per-user quotas:** track usage by user id, not just IP.
- **Timeouts:** set `new OpenAI({ timeout: 30000 })`.
- **Logging:** record `usage` per request to monitor spend.
- **Secrets:** load `OPENAI_API_KEY` from a secret manager.
- **Backoff:** wrap calls with retry on 429/5xx (see `02-api-reference/10-errors-and-rate-limits.md`).
