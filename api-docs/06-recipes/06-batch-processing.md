---
title: Recipe — Batch Processing
description: Process thousands of requests asynchronously at ~50% cost with the Batch API.
---

# Recipe: Batch Processing

The **Batch API** runs large request sets asynchronously (typically within 24h) at **~50% of synchronous price**. Ideal for bulk classification, extraction, embeddings, and evals where latency doesn't matter.

```mermaid
flowchart LR
    A[Build requests.jsonl] --> B[/files purpose=batch/]
    B --> C[/batches create/]
    C --> D[Poll status]
    D -->|completed| E[Download output_file]
    E --> F[Parse results by custom_id]
```

## Full Python workflow

```python
import os, json, time
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

# 1) Build a JSONL of requests (one per line)
inputs = [
    ("doc-1", "Cats are independent and curious animals."),
    ("doc-2", "Quarterly revenue grew 12% year over year."),
    ("doc-3", "The reactor reached critical temperature."),
]

with open("requests.jsonl", "w") as f:
    for custom_id, text in inputs:
        f.write(json.dumps({
            "custom_id": custom_id,
            "method": "POST",
            "url": "/v1/chat/completions",
            "body": {
                "model": "gpt-4o-mini",
                "messages": [
                    {"role": "system", "content": "Classify topic: animals, finance, or science. Reply one word."},
                    {"role": "user", "content": text},
                ],
                "max_tokens": 5,
            },
        }) + "\n")

# 2) Upload the file
batch_file = client.files.create(file=open("requests.jsonl", "rb"), purpose="batch")

# 3) Create the batch
batch = client.batches.create(
    input_file_id=batch_file.id,
    endpoint="/v1/chat/completions",
    completion_window="24h",
)
print("batch id:", batch.id)

# 4) Poll until done
while True:
    batch = client.batches.retrieve(batch.id)
    print("status:", batch.status, "| counts:", batch.request_counts)
    if batch.status in ("completed", "failed", "expired", "cancelled"):
        break
    time.sleep(30)

# 5) Download and parse results
if batch.status == "completed":
    content = client.files.content(batch.output_file_id).text
    for line in content.splitlines():
        row = json.loads(line)
        cid = row["custom_id"]
        body = row["response"]["body"]
        answer = body["choices"][0]["message"]["content"].strip()
        print(cid, "->", answer)

# Errors (if any) go to error_file_id
if batch.error_file_id:
    print("Errors:\n", client.files.content(batch.error_file_id).text)
```

## Batch embeddings

Same flow, with `url: "/v1/embeddings"`:

```python
line = {
    "custom_id": "emb-1",
    "method": "POST",
    "url": "/v1/embeddings",
    "body": {"model": "text-embedding-3-small", "input": "text to embed"},
}
```

Set `endpoint="/v1/embeddings"` when creating the batch.

## Output format

Each output line:

```json
{
  "custom_id": "doc-1",
  "response": {
    "status_code": 200,
    "body": { "choices": [{ "message": { "content": "animals" } }], "usage": {} }
  },
  "error": null
}
```

Match results to inputs via `custom_id` (order is not guaranteed).

## curl create

```bash
curl https://api.openai.com/v1/batches \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"input_file_id":"file-abc","endpoint":"/v1/chat/completions","completion_window":"24h"}'
```

## When to use batch

| Good fit | Avoid |
|----------|-------|
| Bulk classification/extraction | Interactive chat |
| Embedding large corpora | Low-latency requests |
| Offline evals / backfills | Anything user-facing in real time |

## Cost notes

- ~50% cheaper than synchronous — significant at scale.
- Still set `max_tokens` per request.
- Combine with cheap models (`gpt-4o-mini`) for maximum savings.

> Verification needed: confirm batch limits, window options, and discount at https://platform.openai.com/docs/api-reference/batch
