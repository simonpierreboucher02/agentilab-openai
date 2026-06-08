---
title: JavaScript Examples
description: Runnable Node.js examples with the official openai SDK.
---

# JavaScript Examples (Node)

```bash
npm install openai
export OPENAI_API_KEY="sk-..."
```

Use ESM (`"type": "module"` in `package.json`) or `.mjs` files.

```javascript
import OpenAI from "openai";
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
```

## Chat

```javascript
const r = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Explain DNS briefly." }],
  max_tokens: 120,
});
console.log(r.choices[0].message.content);
console.log(r.usage);
```

## Streaming

```javascript
const stream = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Write a 2-line poem." }],
  stream: true,
  max_tokens: 40,
});
for await (const chunk of stream) {
  const piece = chunk.choices[0]?.delta?.content;
  if (piece) process.stdout.write(piece);
}
process.stdout.write("\n");
```

## Responses API

```javascript
const r = await client.responses.create({
  model: "gpt-4o-mini",
  input: "One fact about octopuses.",
  max_output_tokens: 40,
});
console.log(r.output_text);
```

## Structured outputs

```javascript
const r = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Invoice from Acme for 99.50 EUR" }],
  response_format: {
    type: "json_schema",
    json_schema: {
      name: "invoice",
      strict: true,
      schema: {
        type: "object",
        properties: {
          vendor: { type: "string" },
          total: { type: "number" },
          currency: { type: "string" },
        },
        required: ["vendor", "total", "currency"],
        additionalProperties: false,
      },
    },
  },
  max_tokens: 80,
});
console.log(JSON.parse(r.choices[0].message.content));
```

## Embeddings + cosine similarity

```javascript
async function embed(texts) {
  const r = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: texts,
  });
  return r.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}
function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i]*b[i]; na += a[i]**2; nb += b[i]**2; }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
const [q, d] = await embed(["reset password", "recover account login"]);
console.log(cosine(q, d));
```

## Function calling

```javascript
const tools = [{
  type: "function",
  function: {
    name: "multiply",
    description: "Multiply two numbers",
    parameters: {
      type: "object",
      properties: { a: { type: "number" }, b: { type: "number" } },
      required: ["a", "b"],
      additionalProperties: false,
    },
  },
}];

const messages = [{ role: "user", content: "What is 6 times 7?" }];
const r = await client.chat.completions.create({
  model: "gpt-4o-mini", messages, tools, max_tokens: 100,
});
messages.push(r.choices[0].message);

for (const call of r.choices[0].message.tool_calls ?? []) {
  const { a, b } = JSON.parse(call.function.arguments);
  messages.push({ role: "tool", tool_call_id: call.id, content: String(a * b) });
}
const final = await client.chat.completions.create({
  model: "gpt-4o-mini", messages, max_tokens: 40,
});
console.log(final.choices[0].message.content);
```

## Image generation

```javascript
import fs from "node:fs";
const img = await client.images.generate({
  model: "gpt-image-1", prompt: "a teapot on a windowsill", size: "1024x1024", n: 1,
});
fs.writeFileSync("teapot.png", Buffer.from(img.data[0].b64_json, "base64"));
```

## TTS

```javascript
import fs from "node:fs";
const speech = await client.audio.speech.create({
  model: "tts-1", voice: "alloy", input: "Generated with JavaScript.",
});
fs.writeFileSync("out.mp3", Buffer.from(await speech.arrayBuffer()));
```

## Transcription

```javascript
import fs from "node:fs";
const t = await client.audio.transcriptions.create({
  model: "whisper-1",
  file: fs.createReadStream("out.mp3"),
  response_format: "text",
});
console.log(t);
```

## Moderation

```javascript
const m = await client.moderations.create({
  model: "omni-moderation-latest", input: "check me",
});
console.log(m.results[0].flagged);
```

## Error handling + retry

```javascript
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function safeChat(messages, attempts = 5) {
  for (let i = 0; i < attempts; i++) {
    try {
      return await client.chat.completions.create({
        model: "gpt-4o-mini", messages, max_tokens: 100,
      });
    } catch (e) {
      if (e?.code === "insufficient_quota") throw e;
      if (!(e?.status === 429 || e?.status >= 500)) throw e;
      await sleep(Math.min(2 ** i * 1000 + Math.random() * 500, 30000));
    }
  }
  throw new Error("failed after retries");
}
```

## Raw fetch (no SDK)

```javascript
const resp = await fetch("https://api.openai.com/v1/chat/completions", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "hi" }],
    max_tokens: 20,
  }),
});
if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${await resp.text()}`);
const data = await resp.json();
console.log(data.choices[0].message.content);
```
