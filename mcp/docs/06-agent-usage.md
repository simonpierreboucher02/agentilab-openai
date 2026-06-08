# 06 — Agent Usage

How an autonomous agent should *choose* and *combine* the OpenAI tools — with **cost** front and center.

> ⚠️ Every chat/responses/embeddings/image call is **billed**. Moderation and model listing are free. Pick the cheapest path that works.

## Choosing a model by task and cost

| Task | Cheap default | Step up only if needed |
|------|---------------|------------------------|
| Simple chat / classification | `gpt-4o-mini` or `gpt-4.1-nano` | `gpt-4.1`, `gpt-4o` |
| Hard reasoning / multi-step logic | `o4-mini` | `o3`, `gpt-5` |
| Embeddings | `text-embedding-3-small` (1536) | `text-embedding-3-large` (3072) |
| Images | `gpt-image-1` | — |
| Moderation | `omni-moderation-latest` (free) | — |
| TTS | `gpt-4o-mini-tts` | — |
| Transcription | `whisper-1` | — |

**Rule:** start at the cheapest tier; escalate only when output quality is demonstrably insufficient.

## Chat vs. Responses

| Use `openai_chat` when | Use `openai_responses` when |
|------------------------|-----------------------------|
| You want the broadly-compatible classic schema | You want OpenAI's current recommended API |
| Simple message-in/message-out | You need built-in tools, reasoning models, or structured output |
| Existing prompts use `messages` | You start new work or use `o3`/`o4-mini`/`gpt-5` |

Both are billed identically by token. Choose by feature need, not cost.

## Embeddings for RAG

1. Chunk documents (~200–800 tokens per chunk).
2. Embed chunks in **batches** (send an array `input`) with `text-embedding-3-small`.
3. Store vectors + source text in your index.
4. At query time, embed the query, compute **cosine similarity**, take top-k.
5. Feed top-k chunks as context to `openai_chat` / `openai_responses`.

Cosine similarity (vectors are float arrays):

```
cos(a, b) = dot(a, b) / (norm(a) * norm(b))
```

## Moderate before and after

- **Before:** moderate untrusted user input. If `flagged`, refuse or sanitize instead of sending to a paid model.
- **After:** optionally moderate generated output before showing it.
- Moderation is **free**, so use it liberally.

## Always cite usage

After each paid call, read and report the `usage` block:

- chat: `usage.total_tokens`
- responses: `usage.total_tokens` (input + output)
- embeddings: `usage.total_tokens`

Surfacing tokens keeps the user aware of spend.

## Decision flow

```mermaid
flowchart TD
    A[Agent needs OpenAI] --> B{Untrusted input?}
    B -- Yes --> M[openai_moderations - free]
    M -->|flagged| R[Refuse / sanitize]
    M -->|clean| C
    B -- No --> C{Task type}
    C -- Embeddings/RAG --> E[openai_embeddings\ntext-embedding-3-small\nbatch inputs]
    C -- Image --> I[openai_image_generate]
    C -- Audio/files/batch --> G[openai_request - generic]
    C -- Text --> D{Need reasoning / structured / tools?}
    D -- No --> H[openai_chat\ngpt-4o-mini\nset max_tokens]
    D -- Yes --> J[openai_responses\no4-mini or gpt-4.1\nset max_output_tokens]
    H --> U[Read usage, report tokens]
    J --> U
    E --> U
```

## Anti-patterns

- Calling a paid model in a loop without a hard cap.
- Using `gpt-5`/`o3` for trivial tasks.
- Omitting `max_tokens` / `max_output_tokens`.
- Re-embedding unchanged documents (cache them).
- Ignoring the `usage` block.

## Next steps

- [07 — Production deployment](07-production-deployment.md)
- [08 — Troubleshooting](08-troubleshooting.md)

> Verification needed: confirm model names and token accounting with <https://platform.openai.com/docs/api-reference>.
