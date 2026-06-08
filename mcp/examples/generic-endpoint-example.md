# Example — `openai_request` (generic passthrough)

The `openai_request` tool reaches **any** OpenAI endpoint, giving full API coverage beyond the 6 dedicated tools.

> ⚠️ Cost depends on the endpoint. Audio and batch jobs are **billed**.

## Shape

```json
{
  "tool": "openai_request",
  "arguments": {
    "method": "POST",
    "path": "/some/endpoint",
    "body": { }
  }
}
```

- `path` is everything **after** `/v1`.
- `method` defaults to `POST` when a body is present, else `GET`.

---

## Example A — Text-to-speech (`/audio/speech`)

Generate spoken audio from text.

```json
{
  "tool": "openai_request",
  "arguments": {
    "method": "POST",
    "path": "/audio/speech",
    "body": {
      "model": "gpt-4o-mini-tts",
      "voice": "alloy",
      "input": "Welcome to AgentiLab."
    }
  }
}
```

Returns binary audio (MP3 by default). The server surfaces it as base64 or a saved artifact depending on the client. **Billed** per characters synthesized.

---

## Example B — Manage files (`/files`)

List uploaded files:

```json
{ "tool": "openai_request", "arguments": { "method": "GET", "path": "/files" } }
```

```json
{
  "object": "list",
  "data": [
    { "id": "file-abc", "filename": "train.jsonl", "purpose": "fine-tune", "bytes": 12000 }
  ]
}
```

Delete a file:

```json
{ "tool": "openai_request", "arguments": { "method": "DELETE", "path": "/files/file-abc" } }
```

---

## Example C — Batches (`/batches`)

Submit a batch of requests for cheaper, asynchronous processing.

```json
{
  "tool": "openai_request",
  "arguments": {
    "method": "POST",
    "path": "/batches",
    "body": {
      "input_file_id": "file-batch-input",
      "endpoint": "/v1/chat/completions",
      "completion_window": "24h"
    }
  }
}
```

```json
{ "id": "batch_123", "status": "validating", "endpoint": "/v1/chat/completions" }
```

Poll status:

```json
{ "tool": "openai_request", "arguments": { "method": "GET", "path": "/batches/batch_123" } }
```

> The Batch API is **cheaper** per token than synchronous calls (with a longer turnaround) — use it for large non-interactive workloads.

---

## Other endpoints you can reach

| Need | path |
|------|------|
| Transcribe audio | `/audio/transcriptions` (whisper-1) |
| Translate audio | `/audio/translations` |
| Fine-tuning jobs | `/fine_tuning/jobs` |
| Vector stores | `/vector_stores` |
| Uploads | `/uploads` |
| Assistants / threads | `/assistants`, `/threads` |

Anything in the official reference is reachable through `openai_request`.

## Tips

- Always read the endpoint's official spec for the exact `body`.
- Errors come back in the standard `{ "error": {...} }` envelope.
- For audio/file uploads requiring multipart, prefer the file APIs (`/files`, `/uploads`) referenced by id rather than inlining large blobs.

> Verification needed: confirm endpoint paths, bodies, and batch pricing with <https://platform.openai.com/docs/api-reference>.
