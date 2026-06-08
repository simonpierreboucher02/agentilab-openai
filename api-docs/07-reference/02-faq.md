---
title: FAQ
description: Frequently asked questions about the OpenAI API.
---

# FAQ

### 1. How much does the API cost?
Pay-as-you-go, per token (chat/embeddings), per image, or per minute (audio). Moderation is free. Use cheap models (`gpt-4o-mini`), cap `max_tokens`, and use the Batch API for bulk work. See `05-production-patterns/01-cost-control.md`.
> Verification needed: exact prices at https://openai.com/api/pricing

### 2. Is the API included with ChatGPT Plus?
No. API billing is separate from any ChatGPT subscription. You must set up API billing/credits.

### 3. Which model should I start with?
`gpt-4o-mini` for chat/extraction and `text-embedding-3-small` for embeddings. Escalate to `gpt-4.1`/`gpt-4o`/`gpt-5` only if eval shows you need more.

### 4. Chat Completions or Responses API?
Use **Responses** for new projects (unified, built-in tools, optional state). Use **Chat Completions** for existing code or maximum ecosystem compatibility. See `00-overview/05-chat-vs-responses-api.md`.

### 5. What's the difference between `max_tokens` and `max_completion_tokens`?
Both cap output tokens. `max_completion_tokens` is the newer name and is **required** for reasoning models (`o3`, `o4-mini`); `max_tokens` is rejected there. For regular chat models either works.

### 6. How do I stream responses?
Set `stream: true` and iterate over SSE chunks (`delta.content`). See `05-production-patterns/03-streaming.md`.

### 7. How many dimensions do embeddings have?
`text-embedding-3-small` = 1536, `text-embedding-3-large` = 3072, `ada-002` = 1536. The `-3` models support reduced dimensions via the `dimensions` parameter.

### 8. Is moderation really free?
Yes. `/moderations` with `omni-moderation-latest` is free — run it on all user-facing input/output.

### 9. What are reasoning tokens and why is my bill higher?
Reasoning models (`o3`, `o4-mini`, GPT‑5) generate hidden "thinking" tokens, billed as output. Budget for them in `max_completion_tokens`.

### 10. How do I get structured/JSON output reliably?
Use Structured Outputs: `response_format: {type:"json_schema", json_schema:{strict:true,...}}`. See `06-recipes/03-structured-data-extraction.md`.

### 11. Why do I get 429 even though I'm barely sending requests?
Likely `insufficient_quota` (no credits/billing), not a rate limit. Check `error.code`. Add billing; retrying won't help.

### 12. Why 401 invalid_api_key?
Wrong/revoked/missing key, or the key doesn't belong to the org/project you specified. Recreate the key and check env vars.

### 13. What does context_length_exceeded mean?
Your input + requested output exceeds the model's context window. Trim/summarize input, retrieve fewer chunks, or use a larger-context model.

### 14. Which SDKs are official?
Python (`pip install openai`) and Node (`npm i openai`). Both read `OPENAI_API_KEY` automatically and support streaming, retries, and types.

### 15. Can I call the API from a browser/mobile app?
No — your key would be exposed. Use a backend proxy. See `05-production-patterns/04-security-and-keys.md`.

### 16. What are organizations and projects?
Scoping mechanisms. Pass `OpenAI-Organization` / `OpenAI-Project` (or set in the SDK) to attribute usage/billing and enforce per-project keys, limits, and budgets.

### 17. How do I save ~50% on large jobs?
Use the Batch API (`/batches`) for asynchronous work completed within a window. See `06-recipes/06-batch-processing.md`.

### 18. How do I do RAG?
Either self-managed (embed → vector DB → retrieve → chat) or managed (OpenAI vector stores + Responses `file_search`). See `04-agent-integrations/05-rag-with-embeddings.md` and `02-api-reference/09-vector-stores.md`.

### 19. Does the model remember previous messages?
Not by default — resend conversation history each turn. The Responses API offers optional server-side state via `previous_response_id`.

### 20. How do I make output reproducible?
Set `temperature=0` and a `seed` for chat completions. Reproducibility is best-effort, not guaranteed.

### 21. How do I count tokens before sending?
Use `tiktoken` (Python). Rough rule: ~4 characters ≈ 1 token (English).

### 22. What's prompt caching?
On supported models, repeated long prompt prefixes are auto-cached and billed cheaper. Keep stable content at the start of the prompt.
> Verification needed: confirm at https://platform.openai.com/docs/guides/prompt-caching
