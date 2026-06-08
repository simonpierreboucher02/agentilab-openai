---
title: Glossary
description: Key OpenAI API terms defined.
---

# Glossary

**Token** — The unit the model reads/writes. Roughly ~4 characters of English ≈ 1 token. Billing is per token (input + output).

**Context window** — The maximum number of tokens (input + output) a model can handle in one request. Exceeding it raises `context_length_exceeded`.

**Prompt / input tokens** — Tokens you send (messages, system prompt, retrieved context). Billed at the input rate.

**Completion / output tokens** — Tokens the model generates. Usually billed at a higher rate than input.

**Reasoning tokens** — Hidden tokens that reasoning models (`o3`, `o4-mini`, GPT‑5) generate while "thinking." Not shown in the output text but **billed** as output. Budget for them in `max_completion_tokens`.

**Temperature** — Randomness control (0–2). Lower = more deterministic/focused; higher = more varied/creative. Use 0 for extraction/factual tasks.

**top_p (nucleus sampling)** — Alternative to temperature: sample from the smallest set of tokens whose cumulative probability ≥ top_p. Tune one of temperature or top_p, not both.

**max_tokens** — Caps output tokens for chat completions (legacy name; also `max_completion_tokens`).

**max_completion_tokens** — Output cap that supersedes `max_tokens`; **required** for reasoning models.

**max_output_tokens** — The Responses API's output cap.

**Embedding** — A fixed-length numeric vector representing the meaning of text. Similar texts have similar vectors. Used for search, RAG, clustering, classification.

**Dimensions** — Length of an embedding vector (e.g. 1536 for `text-embedding-3-small`, 3072 for `-large`). `-3` models can reduce dimensions via the `dimensions` param.

**Cosine similarity** — Common metric for comparing embeddings; closer to 1 = more similar.

**Function / tool calling** — The model emits a structured request to call a function you defined (name + JSON args). You execute it and feed back the result.

**tool_choice** — Controls tool calling: `auto`, `none`, `required`, or force a specific tool.

**Structured Outputs** — `response_format: json_schema` with `strict: true` guarantees the model's output conforms to your JSON Schema.

**JSON mode** — `response_format: {"type":"json_object"}` forces valid JSON (no fixed schema).

**Streaming (SSE)** — `stream: true` returns Server-Sent Events token-by-token instead of one final response.

**System / developer message** — Instruction that sets behavior/role for the assistant (in Responses API: `instructions`).

**RAG (Retrieval-Augmented Generation)** — Retrieve relevant documents (often via embeddings) and inject them into the prompt so the model answers from your data.

**Vector store** — OpenAI-managed storage that chunks/embeds/indexes files for the Responses `file_search` tool.

**Fine-tuning** — Training a base model on your examples to specialize tone/format/behavior.

**Batch API** — Asynchronous bulk processing at ~50% cost, completed within a window (e.g. 24h).

**Prompt caching** — Automatic discount on repeated long prompt prefixes on supported models.

**TPM / RPM** — Tokens per minute / requests per minute rate limits (per model, scale with usage tier).

**Usage tier** — Account tier (based on cumulative spend) that determines rate limits.

**insufficient_quota** — 429 cause meaning no credits/billing — retrying won't help.

**Idempotency key** — Header ensuring a retried request isn't processed (or charged) twice.

**Seed** — Best-effort reproducibility parameter for chat completions.

**logprobs** — Optional per-token log-probabilities of the output.

**finish_reason** — Why generation stopped: `stop`, `length`, `tool_calls`, `content_filter`.
