---
title: React Frontend Example
description: A React chat UI that calls your backend proxy (never OpenAI directly) and streams tokens.
---

# React Frontend Example

> WARNING: **Never call the OpenAI API directly from the browser.** Any key in frontend code (even in `.env` bundled by Vite/CRA) is visible to users and will be stolen. Always go through your backend proxy (see `05-node-express-backend.md`).

```mermaid
flowchart LR
    A[React app] -->|fetch /api/chat/stream| B[Your backend]
    B -->|key hidden| C[OpenAI]
    C --> B --> A
```

## Non-streaming version

```jsx
import { useState } from "react";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    if (!input.trim()) return;
    const next = [...messages, { role: "user", content: input }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "request failed");
      setMessages([...next, { role: "assistant", content: data.content }]);
    } catch (e) {
      setMessages([...next, { role: "assistant", content: `Error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 600, margin: "0 auto" }}>
      {messages.map((m, i) => (
        <p key={i}><b>{m.role}:</b> {m.content}</p>
      ))}
      <input value={input} onChange={(e) => setInput(e.target.value)}
             onKeyDown={(e) => e.key === "Enter" && send()}
             disabled={loading} placeholder="Type a message" />
      <button onClick={send} disabled={loading}>Send</button>
    </div>
  );
}
```

## Streaming version (token-by-token)

Reads the SSE stream from `/api/chat/stream` and appends deltas live.

```jsx
import { useState, useRef } from "react";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

export default function StreamingChat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const partial = useRef("");

  async function send() {
    if (!input.trim()) return;
    const next = [...messages, { role: "user", content: input }];
    setMessages(next);
    setInput("");
    setStreaming(true);
    partial.current = "";

    const res = await fetch(`${API}/api/chat/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: next }),
    });

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    // add an empty assistant message we will fill
    setMessages((m) => [...m, { role: "assistant", content: "" }]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n\n");
      buffer = lines.pop(); // keep incomplete tail

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const payload = line.slice(6);
        if (payload === "[DONE]") continue;
        try {
          const { delta, error } = JSON.parse(payload);
          if (error) throw new Error(error);
          if (delta) {
            partial.current += delta;
            setMessages((m) => {
              const copy = [...m];
              copy[copy.length - 1] = { role: "assistant", content: partial.current };
              return copy;
            });
          }
        } catch { /* ignore parse errors on keep-alives */ }
      }
    }
    setStreaming(false);
  }

  return (
    <div style={{ maxWidth: 600, margin: "0 auto" }}>
      {messages.map((m, i) => (
        <p key={i}><b>{m.role}:</b> {m.content}</p>
      ))}
      <input value={input} onChange={(e) => setInput(e.target.value)}
             onKeyDown={(e) => e.key === "Enter" && send()}
             disabled={streaming} placeholder="Type a message" />
      <button onClick={send} disabled={streaming}>Send</button>
    </div>
  );
}
```

## Key points

- Frontend only ever talks to **your** backend.
- The backend holds `OPENAI_API_KEY` and enforces validation, moderation, rate limits, and `max_tokens`.
- `VITE_BACKEND_URL` points to your proxy — it is **not** an OpenAI key and is safe to expose.
