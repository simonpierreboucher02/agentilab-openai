---
title: RAG with Embeddings
description: Build retrieval-augmented generation — embed documents, store vectors, retrieve top-k, and answer with cited context.
---

# RAG with Embeddings

Retrieval-Augmented Generation grounds the model in **your** data: embed your documents, retrieve the most relevant chunks for a query, and feed them into the chat prompt so the model answers from facts (and cites them).

## Pipeline

```mermaid
flowchart TD
    subgraph Index time
      A[Documents] --> B[Chunk ~500 tokens]
      B --> C[/embeddings/]
      C --> D[(Vector store)]
    end
    subgraph Query time
      E[User question] --> F[/embeddings/]
      F --> G[Top-k similarity search]
      D --> G
      G --> H[Build prompt with chunks]
      H --> I[/chat with context/]
      I --> J[Answer + citations]
    end
```

## Self-managed example (Python, in-memory)

For production use a real vector DB (pgvector, Pinecone, Qdrant, Weaviate). This shows the mechanics.

```python
import os, numpy as np
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
EMB_MODEL = "text-embedding-3-small"

# 1) Corpus (each item is a chunk with an id + text)
docs = [
    {"id": "policy-1", "text": "Refunds are available within 30 days of purchase."},
    {"id": "policy-2", "text": "Shipping takes 3-5 business days within the US."},
    {"id": "policy-3", "text": "Support hours are 9am to 5pm Eastern, Monday-Friday."},
]

def embed(texts):
    r = client.embeddings.create(model=EMB_MODEL, input=texts)
    return [np.array(d.embedding) for d in sorted(r.data, key=lambda d: d.index)]

# 2) Index (cache these vectors in a DB in production)
vectors = embed([d["text"] for d in docs])

def cosine(a, b):
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))

# 3) Retrieve top-k
def retrieve(query, k=2):
    qv = embed([query])[0]
    scored = sorted(
        ({"doc": d, "score": cosine(qv, v)} for d, v in zip(docs, vectors)),
        key=lambda x: x["score"], reverse=True,
    )
    return scored[:k]

# 4) Generate grounded answer with citations
def answer(query):
    hits = retrieve(query)
    context = "\n".join(f"[{h['doc']['id']}] {h['doc']['text']}" for h in hits)
    r = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system",
             "content": "Answer ONLY from the context. Cite source ids in [brackets]. "
                        "If the answer isn't in the context, say you don't know."},
            {"role": "user",
             "content": f"Context:\n{context}\n\nQuestion: {query}"},
        ],
        max_tokens=200, temperature=0,
    )
    return r.choices[0].message.content

print(answer("How long do I have to get a refund?"))
# -> "You have 30 days to request a refund. [policy-1]"
```

## Citing chunks

Keep an id (and ideally source URL/page) with each chunk. Instruct the model to cite ids, then map them back to human-readable sources in your UI.

## Chunking guidance

| Decision | Recommendation |
|----------|----------------|
| Chunk size | ~300–800 tokens |
| Overlap | ~10–20% to preserve context across boundaries |
| Metadata | id, source, title, position |
| Split on | Headings/paragraphs, not mid-sentence |

## Managed alternative

OpenAI's **vector stores** + Responses `file_search` do chunking/embedding/retrieval for you. See `02-api-reference/09-vector-stores.md`.

```python
r = client.responses.create(
    model="gpt-4o-mini",
    input="How long do I have to get a refund?",
    tools=[{"type": "file_search", "vector_store_ids": [os.environ["VECTOR_STORE_ID"]]}],
    max_output_tokens=200,
)
print(r.output_text)
```

## Cost tips

- Embed once, **cache** vectors; only re-embed changed chunks.
- `text-embedding-3-small` is the cheap default; upgrade to `-large` only if recall is weak.
- Retrieve a small `k` (2–6) to keep prompt input tokens (and cost) down.
- Set `temperature=0` for factual grounding.

Full recipe: `06-recipes/02-rag-pipeline.md`.
