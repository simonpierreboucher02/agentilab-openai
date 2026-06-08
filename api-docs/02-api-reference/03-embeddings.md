---
title: Embeddings API
description: Reference for POST /embeddings — models, dimensions, batching, encoding formats, and RAG usage.
featured: true
---

# Embeddings — `POST /embeddings`

Turn text into dense vectors for semantic search, RAG, clustering, and classification.

```
POST https://api.openai.com/v1/embeddings
```

## Models

| Model | Dimensions | Notes |
|-------|-----------|-------|
| `text-embedding-3-small` | 1536 | Cheap default — recommended |
| `text-embedding-3-large` | 3072 | Higher quality / recall |
| `text-embedding-ada-002` | 1536 | Legacy |

The `-3` models support **dimension reduction** via the `dimensions` parameter (e.g. ask `-large` for 1024 dims to save storage).

## Parameters

| Param | Type | Notes |
|-------|------|-------|
| `model` | string | **Required** |
| `input` | string \| array | **Required.** One string or a batch (array) |
| `dimensions` | int | Reduce output size (`-3` models only) |
| `encoding_format` | string | `float` (default) or `base64` (compact) |
| `user` | string | End-user id |

## Response schema

```json
{
  "object": "list",
  "data": [
    {"object": "embedding", "index": 0, "embedding": [0.0023, -0.011, "..."]}
  ],
  "model": "text-embedding-3-small",
  "usage": {"prompt_tokens": 8, "total_tokens": 8}
}
```

## Single embedding

### Python

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

r = client.embeddings.create(
    model="text-embedding-3-small",
    input="The quick brown fox.",
)
vec = r.data[0].embedding
print(len(vec))  # 1536
```

### curl

```bash
curl https://api.openai.com/v1/embeddings \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"text-embedding-3-small","input":"The quick brown fox."}'
```

## Batch embeddings (efficient)

Send many strings per request to reduce overhead and stay under rate limits.

```python
texts = ["first chunk", "second chunk", "third chunk"]
r = client.embeddings.create(model="text-embedding-3-small", input=texts)
vectors = [d.embedding for d in sorted(r.data, key=lambda d: d.index)]
print(len(vectors), len(vectors[0]))
```

> Keep batches reasonable (e.g. ≤ a few hundred chunks, within token limits). Order is by `index`, but sorting is a safe habit.

## Dimension reduction

```python
r = client.embeddings.create(
    model="text-embedding-3-large",
    input="reduce my size",
    dimensions=1024,   # smaller = cheaper storage, slightly less recall
)
print(len(r.data[0].embedding))  # 1024
```

## Cosine similarity

```python
import numpy as np

def cosine(a, b):
    a, b = np.array(a), np.array(b)
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))

q = client.embeddings.create(model="text-embedding-3-small",
                             input="how to reset password").data[0].embedding
doc = client.embeddings.create(model="text-embedding-3-small",
                               input="Steps to recover your account login").data[0].embedding
print(cosine(q, doc))
```

## RAG usage pattern

```mermaid
flowchart LR
    A[Documents] --> B[Chunk]
    B --> C[/embeddings/]
    C --> D[(Vector DB)]
    E[User query] --> F[/embeddings/]
    F --> G[Similarity search in DB]
    D --> G
    G --> H[Top-k chunks]
    H --> I[/chat/completions with context/]
    I --> J[Cited answer]
```

1. Chunk documents (~200–800 tokens with overlap).
2. Embed each chunk, store vector + text + metadata in a vector DB.
3. At query time, embed the query and find nearest chunks.
4. Inject chunks into the chat prompt; ask the model to cite them.

Full walkthrough: `04-agent-integrations/05-rag-with-embeddings.md` and `06-recipes/02-rag-pipeline.md`.

## Cost tips

- `text-embedding-3-small` is far cheaper than `-large`; only upgrade if recall is poor.
- **Cache embeddings** — never re-embed unchanged text; key by content hash.
- Batch inputs to cut request overhead.
- Reduce `dimensions` to shrink vector-DB storage and query cost.

## Notes

- Normalize vectors if your vector DB uses dot-product similarity (OpenAI embeddings are already roughly unit-norm).
- Same model must be used for indexing and querying.

> Official reference: https://platform.openai.com/docs/api-reference/embeddings
