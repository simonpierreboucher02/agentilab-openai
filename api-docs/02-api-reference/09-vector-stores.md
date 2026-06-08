---
title: Vector Stores API
description: Reference for /vector_stores — managed retrieval (RAG) powering the Responses API file_search tool.
---

# Vector Stores — `/vector_stores`

A **vector store** is OpenAI-managed storage that chunks, embeds, and indexes your files so the Responses API `file_search` tool can retrieve from them. Use it for managed RAG without running your own vector database.

| Endpoint | Purpose |
|----------|---------|
| `POST /vector_stores` | Create a store |
| `GET /vector_stores` | List |
| `GET /vector_stores/{id}` | Retrieve |
| `DELETE /vector_stores/{id}` | Delete |
| `POST /vector_stores/{id}/files` | Attach an uploaded file |
| `GET /vector_stores/{id}/files` | List files in store |
| `DELETE /vector_stores/{id}/files/{file_id}` | Detach a file |
| `POST /vector_stores/{id}/search` | Direct similarity search |

## Flow

```mermaid
flowchart LR
    A[Upload file<br/>/files purpose=user_data] --> B[Create vector store]
    B --> C[Attach file to store]
    C --> D[OpenAI chunks + embeds]
    D --> E[/responses with file_search tool/]
    E --> F[Answer citing files]
```

## 1) Create a store and add files

```python
import os, time
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

# Upload the source document
f = client.files.create(file=open("handbook.pdf", "rb"), purpose="user_data")

# Create the store
store = client.vector_stores.create(name="company-handbook")

# Attach the file (triggers chunk + embed)
client.vector_stores.files.create(vector_store_id=store.id, file_id=f.id)

# Wait until indexed
while True:
    s = client.vector_stores.retrieve(store.id)
    if s.file_counts.in_progress == 0:
        break
    time.sleep(2)
print("ready:", store.id)
```

### Convenience: upload + poll in one call

```python
client.vector_stores.file_batches.upload_and_poll(
    vector_store_id=store.id,
    files=[open("handbook.pdf", "rb"), open("faq.md", "rb")],
)
```

## 2) Query via Responses + file_search

```python
r = client.responses.create(
    model="gpt-4o-mini",
    input="What is our parental leave policy?",
    tools=[{"type": "file_search", "vector_store_ids": [store.id]}],
    max_output_tokens=300,
)
print(r.output_text)
```

The model retrieves relevant chunks and answers with citations to the source files.

## 3) Direct search (no generation)

```python
results = client.vector_stores.search(
    vector_store_id=store.id,
    query="parental leave",
)
for item in results.data:
    print(item.score, item.content)
```

## curl: create store

```bash
curl https://api.openai.com/v1/vector_stores \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"company-handbook"}'
```

## Managed vector store vs. your own vector DB

| | OpenAI vector store | Your own (pgvector, Pinecone, etc.) |
|---|---------------------|--------------------------------------|
| Setup | Minimal | You run/host it |
| Chunking/embedding | Automatic | You control |
| Cost | Storage + retrieval fees | Your infra + embedding API |
| Control | Less | Full (chunking, filters, hybrid search) |
| Best for | Fast managed RAG | Custom pipelines, scale, portability |

See `04-agent-integrations/05-rag-with-embeddings.md` for the self-managed approach.

## Cost tips

- Vector stores bill for **storage**; delete stores/files you no longer need.
- `file_search` retrieval consumes input tokens (retrieved chunks count) — keep `max_output_tokens` set.

> Verification needed: confirm vector store pricing and limits at https://platform.openai.com/docs/api-reference/vector-stores
