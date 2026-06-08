---
title: Recipe — RAG Pipeline
description: "An end-to-end retrieval-augmented generation script: ingest, embed, store, retrieve, and answer with citations."
---

# Recipe: RAG Pipeline

A self-contained RAG pipeline. Swap the in-memory store for a real vector DB in production.

```mermaid
flowchart LR
    A[Files] --> B[Chunk] --> C[/embeddings/] --> D[(Store)]
    E[Question] --> F[/embed query/] --> G[Top-k] --> H[/chat + context/] --> I[Cited answer]
    D --> G
```

## Full Python script

```python
import os, glob, hashlib, json, numpy as np
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"], timeout=30)
EMB_MODEL = "text-embedding-3-small"
CHAT_MODEL = "gpt-4o-mini"
CACHE_PATH = "embeddings_cache.json"

# ---------- chunking ----------
def chunk_text(text, size=600, overlap=100):
    words = text.split()
    chunks, i = [], 0
    while i < len(words):
        chunks.append(" ".join(words[i:i + size]))
        i += size - overlap
    return chunks

# ---------- embedding with on-disk cache ----------
def load_cache():
    if os.path.exists(CACHE_PATH):
        return json.load(open(CACHE_PATH))
    return {}

def save_cache(cache):
    json.dump(cache, open(CACHE_PATH, "w"))

def embed(texts, cache):
    todo = [t for t in texts if hashlib.sha256(t.encode()).hexdigest() not in cache]
    if todo:
        r = client.embeddings.create(model=EMB_MODEL, input=todo)
        for t, d in zip(todo, sorted(r.data, key=lambda x: x.index)):
            cache[hashlib.sha256(t.encode()).hexdigest()] = d.embedding
    return [np.array(cache[hashlib.sha256(t.encode()).hexdigest()]) for t in texts]

# ---------- ingest ----------
def ingest(folder):
    cache = load_cache()
    index = []  # list of {id, text, vector}
    for path in glob.glob(os.path.join(folder, "*.txt")):
        text = open(path, encoding="utf-8").read()
        chunks = chunk_text(text)
        vectors = embed(chunks, cache)
        for j, (ch, v) in enumerate(zip(chunks, vectors)):
            index.append({"id": f"{os.path.basename(path)}#{j}", "text": ch, "vector": v})
    save_cache(cache)
    return index, cache

# ---------- retrieve ----------
def cosine(a, b):
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))

def retrieve(query, index, cache, k=4):
    qv = embed([query], cache)[0]
    scored = sorted(index, key=lambda c: cosine(qv, c["vector"]), reverse=True)
    return scored[:k]

# ---------- answer ----------
def answer(query, index, cache):
    hits = retrieve(query, index, cache)
    context = "\n\n".join(f"[{h['id']}]\n{h['text']}" for h in hits)
    r = client.chat.completions.create(
        model=CHAT_MODEL,
        messages=[
            {"role": "system",
             "content": "Answer using ONLY the context. Cite source ids in [brackets]. "
                        "If unknown, say you don't know."},
            {"role": "user", "content": f"Context:\n{context}\n\nQuestion: {query}"},
        ],
        temperature=0, max_tokens=300,
    )
    return r.choices[0].message.content, [h["id"] for h in hits]

if __name__ == "__main__":
    index, cache = ingest("./docs")    # folder of .txt files
    ans, sources = answer("What is the refund window?", index, cache)
    print(ans)
    print("Sources considered:", sources)
```

## Run

```bash
export OPENAI_API_KEY="sk-..."
mkdir -p docs && echo "Refunds are available within 30 days of purchase." > docs/policy.txt
pip install openai numpy
python rag.py
```

## Production upgrades

| Concern | Upgrade |
|---------|---------|
| Persistence/scale | pgvector, Pinecone, Qdrant, Weaviate |
| Better recall | Hybrid (keyword + vector) + reranking |
| Larger docs | PDF/HTML parsing, semantic chunking |
| Managed | OpenAI vector stores + `file_search` (`02-api-reference/09-vector-stores.md`) |

## Cost notes

- The on-disk cache means each chunk is embedded **once**.
- `text-embedding-3-small` + small `k` keep both indexing and query cost low.
- `temperature=0` and a strict system prompt reduce hallucination.
