# Example — `openai_embeddings` (RAG)

Build a minimal retrieval-augmented generation (RAG) flow using embeddings.

> ⚠️ **Billed call.** Embeddings are cheap but not free. Use `text-embedding-3-small` and **batch** inputs.

## Goal

Index a small knowledge base, then answer a question using the most relevant chunk.

## Step 1 — Embed the knowledge base (batched)

Send all chunks in **one** call via an array `input` to minimize overhead.

```json
{
  "tool": "openai_embeddings",
  "arguments": {
    "model": "text-embedding-3-small",
    "input": [
      "The Eiffel Tower is located in Paris, France.",
      "The Great Wall of China is visible over thousands of kilometers.",
      "Mount Everest is the tallest mountain above sea level."
    ]
  }
}
```

Response (abridged):

```json
{
  "object": "list",
  "data": [
    { "index": 0, "embedding": [0.011, -0.022, "...1536 floats..."] },
    { "index": 1, "embedding": [0.004, 0.031, "...1536 floats..."] },
    { "index": 2, "embedding": [-0.009, 0.017, "...1536 floats..."] }
  ],
  "model": "text-embedding-3-small",
  "usage": { "prompt_tokens": 33, "total_tokens": 33 }
}
```

Store each `embedding` alongside its source text in your vector index. `text-embedding-3-small` → **1536** dims; `text-embedding-3-large` → **3072** dims.

## Step 2 — Embed the query

```json
{
  "tool": "openai_embeddings",
  "arguments": { "model": "text-embedding-3-small", "input": "Where is the Eiffel Tower?" }
}
```

## Step 3 — Cosine similarity

Compare the query vector to each stored vector and pick the highest score.

```
cos(q, d) = dot(q, d) / (||q|| * ||d||)
```

For this query, chunk 0 ("The Eiffel Tower is located in Paris, France.") wins.

## Step 4 — Generate the answer with context

Feed the top chunk into a cheap chat model:

```json
{
  "tool": "openai_chat",
  "arguments": {
    "model": "gpt-4o-mini",
    "messages": [
      { "role": "system", "content": "Answer only from the provided context." },
      { "role": "user", "content": "Context: The Eiffel Tower is located in Paris, France.\n\nQuestion: Where is the Eiffel Tower?" }
    ],
    "max_tokens": 30
  }
}
```

Answer: "The Eiffel Tower is in Paris, France."

## Best practices

- **Same model** for indexing and querying — never mix `-small` and `-large` vectors.
- **Batch** all chunks in one embeddings call.
- **Cache** embeddings; re-embed only changed documents.
- Chunk to ~200–800 tokens.
- Use `dimensions` to truncate vectors if your store needs smaller ones (3-series only).

## Cost note

Indexing cost scales with total tokens embedded. Avoid re-embedding unchanged content; persist vectors.

> Verification needed: confirm dimensions and pricing with <https://platform.openai.com/docs/api-reference>.
