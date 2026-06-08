---
title: TypeScript Examples
description: Typed examples with the official openai SDK in TypeScript.
---

# TypeScript Examples

```bash
npm install openai
npm install -D typescript tsx @types/node
export OPENAI_API_KEY="sk-..."
```

`tsconfig.json` essentials: `"module": "ESNext"`, `"moduleResolution": "Bundler"` (or `"NodeNext"`), `"target": "ES2022"`, `"strict": true`.

Run with `npx tsx file.ts`.

```typescript
import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
```

## Chat with typed helpers

```typescript
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

const messages: ChatCompletionMessageParam[] = [
  { role: "system", content: "You are concise." },
  { role: "user", content: "What is TypeScript?" },
];

const r = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages,
  max_tokens: 80,
});

console.log(r.choices[0].message.content);
```

## Streaming

```typescript
const stream = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Count to 3." }],
  stream: true,
  max_tokens: 20,
});

for await (const chunk of stream) {
  const delta = chunk.choices[0]?.delta?.content ?? "";
  process.stdout.write(delta);
}
process.stdout.write("\n");
```

## Structured outputs with Zod (SDK helper)

```typescript
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const Person = z.object({
  name: z.string(),
  age: z.number().int(),
  email: z.string(),
});

const r = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Ada Lovelace, 36, ada@math.org" }],
  response_format: zodResponseFormat(Person, "person"),
  max_tokens: 80,
});

const parsed: z.infer<typeof Person> = JSON.parse(
  r.choices[0].message.content ?? "{}",
);
console.log(parsed.name, parsed.age);
```

## Responses API (typed)

```typescript
const r = await client.responses.create({
  model: "gpt-4o-mini",
  input: "One sentence about Saturn.",
  max_output_tokens: 40,
});
console.log(r.output_text);
```

## Embeddings

```typescript
async function embed(texts: string[]): Promise<number[][]> {
  const r = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: texts,
  });
  return r.data
    .sort((a, b) => a.index - b.index)
    .map((d) => d.embedding);
}

const vectors = await embed(["hello", "world"]);
console.log(vectors.length, vectors[0].length);
```

## Function calling (typed loop)

```typescript
import type { ChatCompletionTool } from "openai/resources/chat/completions";

const tools: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_time",
      description: "Return current ISO time for a timezone",
      parameters: {
        type: "object",
        properties: { tz: { type: "string" } },
        required: ["tz"],
        additionalProperties: false,
      },
    },
  },
];

function getTime(tz: string): string {
  return new Date().toLocaleString("en-US", { timeZone: tz });
}

const messages: any[] = [{ role: "user", content: "What time is it in Tokyo?" }];
const r = await client.chat.completions.create({
  model: "gpt-4o-mini", messages, tools, max_tokens: 100,
});
messages.push(r.choices[0].message);

for (const call of r.choices[0].message.tool_calls ?? []) {
  const args = JSON.parse(call.function.arguments) as { tz: string };
  messages.push({
    role: "tool",
    tool_call_id: call.id,
    content: getTime(args.tz),
  });
}

const final = await client.chat.completions.create({
  model: "gpt-4o-mini", messages, max_tokens: 50,
});
console.log(final.choices[0].message.content);
```

## Typed error handling

```typescript
import { APIError, RateLimitError } from "openai";

try {
  await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "hi" }],
    max_tokens: 10,
  });
} catch (err) {
  if (err instanceof RateLimitError) {
    console.error("Rate limited:", err.code);
  } else if (err instanceof APIError) {
    console.error(`API error ${err.status}:`, err.message);
  } else {
    throw err;
  }
}
```
