---
title: Files, Fine-tuning & Batch
description: Reference for /files, /fine_tuning/jobs, and /batches — upload data, train custom models, and run bulk async jobs at ~50% cost.
---

# Files, Fine-tuning & Batch

## Files — `/files`

Upload data used by fine-tuning, batch, and file_search.

| Endpoint | Purpose |
|----------|---------|
| `POST /files` | Upload (multipart) with a `purpose` |
| `GET /files` | List files |
| `GET /files/{id}` | Retrieve metadata |
| `GET /files/{id}/content` | Download content |
| `DELETE /files/{id}` | Delete |

`purpose` values: `fine-tune`, `batch`, `assistants`/`user_data` (for retrieval), etc.

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

f = client.files.create(
    file=open("training.jsonl", "rb"),
    purpose="fine-tune",
)
print(f.id, f.bytes, f.status)
```

```bash
curl https://api.openai.com/v1/files \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -F purpose="fine-tune" \
  -F file="@training.jsonl"
```

---

## Fine-tuning — `/fine_tuning/jobs`

Train a base model on your examples to lock in tone, format, or task behavior.

| Endpoint | Purpose |
|----------|---------|
| `POST /fine_tuning/jobs` | Start a job |
| `GET /fine_tuning/jobs` | List jobs |
| `GET /fine_tuning/jobs/{id}` | Job status |
| `POST /fine_tuning/jobs/{id}/cancel` | Cancel |
| `GET /fine_tuning/jobs/{id}/events` | Training events |

### Training data format (JSONL, chat)

```jsonl
{"messages":[{"role":"system","content":"You are a support bot."},{"role":"user","content":"Refund?"},{"role":"assistant","content":"You can request a refund within 30 days."}]}
{"messages":[{"role":"user","content":"Hours?"},{"role":"assistant","content":"We are open 9am-5pm ET."}]}
```

### Start a job

```python
job = client.fine_tuning.jobs.create(
    training_file=f.id,            # the uploaded file id
    model="gpt-4o-mini-2024-07-18",
)
print(job.id, job.status)

# Poll status
import time
while True:
    job = client.fine_tuning.jobs.retrieve(job.id)
    print(job.status)
    if job.status in ("succeeded", "failed", "cancelled"):
        break
    time.sleep(30)

print("Fine-tuned model:", job.fine_tuned_model)
```

### Use the fine-tuned model

```python
r = client.chat.completions.create(
    model=job.fine_tuned_model,   # ft:gpt-4o-mini:...:abc
    messages=[{"role": "user", "content": "What are your hours?"}],
    max_tokens=50,
)
print(r.choices[0].message.content)
```

> Fine-tuning has training cost (per token trained) plus higher inference cost. Prefer prompting/RAG first; fine-tune only when prompting can't achieve the format/behavior.

---

## Batch — `/batches`

Run large sets of requests **asynchronously at ~50% of synchronous cost**. Good for offline jobs (bulk classification, embeddings, evals) where latency doesn't matter (typically within 24h).

| Endpoint | Purpose |
|----------|---------|
| `POST /batches` | Create a batch from an uploaded JSONL |
| `GET /batches/{id}` | Status |
| `GET /batches` | List |
| `POST /batches/{id}/cancel` | Cancel |

### Workflow

```mermaid
flowchart LR
    A[Build requests.jsonl] --> B[/files purpose=batch/]
    B --> C[/batches create/]
    C --> D[Poll status]
    D -->|completed| E[Download output file]
```

### 1) Build a JSONL of requests

Each line is a request with a `custom_id`, method, url, and body.

```jsonl
{"custom_id":"req-1","method":"POST","url":"/v1/chat/completions","body":{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Summarize: cats are great."}],"max_tokens":40}}
{"custom_id":"req-2","method":"POST","url":"/v1/chat/completions","body":{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Summarize: dogs are loyal."}],"max_tokens":40}}
```

### 2) Upload and create

```python
batch_file = client.files.create(
    file=open("requests.jsonl", "rb"), purpose="batch"
)

batch = client.batches.create(
    input_file_id=batch_file.id,
    endpoint="/v1/chat/completions",
    completion_window="24h",
)
print(batch.id, batch.status)
```

### 3) Poll and fetch results

```python
import time
while True:
    batch = client.batches.retrieve(batch.id)
    print(batch.status)
    if batch.status in ("completed", "failed", "expired", "cancelled"):
        break
    time.sleep(60)

if batch.status == "completed":
    content = client.files.content(batch.output_file_id).text
    for line in content.splitlines():
        print(line)   # one JSON result per custom_id
```

### curl create

```bash
curl https://api.openai.com/v1/batches \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"input_file_id":"file-abc","endpoint":"/v1/chat/completions","completion_window":"24h"}'
```

## Cost tips

- Batch = ~50% off — use it for any non-interactive bulk work, including embeddings.
- Fine-tuning adds training + premium inference cost; exhaust prompting/RAG first.
- Delete unused uploaded files.

> Official reference: https://platform.openai.com/docs/api-reference/files, /fine-tuning, /batch
