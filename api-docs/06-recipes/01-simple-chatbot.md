---
title: Recipe — Simple Chatbot
description: A minimal multi-turn chatbot with history, streaming, and cost controls.
---

# Recipe: Simple Chatbot

A CLI chatbot that keeps conversation history, streams replies, and caps cost.

## Python (streaming CLI)

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"], timeout=30)

SYSTEM = "You are a friendly, concise assistant."
MODEL = "gpt-4o-mini"
MAX_TURNS = 20  # trim history to control cost

def main():
    history = [{"role": "system", "content": SYSTEM}]
    print("Chatbot ready. Type 'quit' to exit.\n")
    while True:
        user = input("You: ").strip()
        if user.lower() in {"quit", "exit"}:
            break
        if not user:
            continue

        history.append({"role": "user", "content": user})
        # keep system + last MAX_TURNS messages
        trimmed = [history[0]] + history[1:][-MAX_TURNS:]

        print("Bot: ", end="", flush=True)
        chunks = []
        stream = client.chat.completions.create(
            model=MODEL, messages=trimmed, stream=True, max_tokens=300,
        )
        for c in stream:
            piece = c.choices[0].delta.content
            if piece:
                chunks.append(piece)
                print(piece, end="", flush=True)
        print("\n")
        history.append({"role": "assistant", "content": "".join(chunks)})

if __name__ == "__main__":
    main()
```

Run:

```bash
export OPENAI_API_KEY="sk-..."
python chatbot.py
```

## Node (streaming CLI)

```javascript
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 30000 });
const rl = readline.createInterface({ input: stdin, output: stdout });

const history = [{ role: "system", content: "You are a friendly, concise assistant." }];

while (true) {
  const user = (await rl.question("You: ")).trim();
  if (["quit", "exit"].includes(user.toLowerCase())) break;
  if (!user) continue;

  history.push({ role: "user", content: user });
  const trimmed = [history[0], ...history.slice(1).slice(-20)];

  stdout.write("Bot: ");
  const stream = await client.chat.completions.create({
    model: "gpt-4o-mini", messages: trimmed, stream: true, max_tokens: 300,
  });
  let full = "";
  for await (const c of stream) {
    const piece = c.choices[0]?.delta?.content;
    if (piece) { full += piece; stdout.write(piece); }
  }
  stdout.write("\n\n");
  history.push({ role: "assistant", content: full });
}
rl.close();
```

## Add moderation (recommended)

```python
mod = client.moderations.create(model="omni-moderation-latest", input=user)
if mod.results[0].flagged:
    print("Bot: I can't help with that.\n")
    continue
```

## Cost notes

- `gpt-4o-mini` + `max_tokens=300` keeps per-message cost tiny.
- Trimming history (`MAX_TURNS`) prevents unbounded prompt growth.
- For production, move this behind a backend proxy (`03-code-examples/05-node-express-backend.md`).
