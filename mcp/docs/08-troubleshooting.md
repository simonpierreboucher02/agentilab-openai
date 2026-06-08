# 08 — Troubleshooting

Common failures and how to resolve them. Errors follow the `{ "error": { message, type, param, code } }` envelope (see [05 — Error handling](05-error-handling.md)).

## 401 — `invalid_api_key`

**Symptom:** every call fails with `401`.

**Causes & fixes:**

- `OPENAI_API_KEY` is unset → set it in the MCP `env` or shell.
- Key is wrong, truncated, or revoked → generate a new key at <https://platform.openai.com/api-keys>.
- Wrong org/project for the key → align `OPENAI_ORG` / `OPENAI_PROJECT`.

**Do NOT retry** — a 401 will never succeed without a corrected key.

## 429 — rate limit or quota

**Symptom:** `429` with either a rate-limit message or `insufficient_quota`.

- **Rate limit:** you're sending too fast. Slow down; the server already backs off up to `OPENAI_MAX_RETRIES`. Respect `Retry-After`.
- **Quota (`insufficient_quota`):** no billing credit. Add a payment method / credit; raise limits. Retrying does **not** help.

## `model_not_found` / 404

**Symptom:** `404` with `model_not_found`.

- Typo in the model name → verify with `openai_models`.
- Your key/project lacks access to that model (e.g. `gpt-5`, `o3`) → request access or use an available model.
- Model deprecated/renamed → list current models via `openai_models`.

```json
{ "tool": "openai_models", "arguments": {} }
```

## `context_length_exceeded`

**Symptom:** `400` with `context_length_exceeded`.

- Prompt + expected output exceed the model's window.
- **Fixes:** trim/summarize input, reduce `max_tokens`, chunk the work, or switch to a larger-context model.

## Image base64 payload too large

**Symptom:** `openai_image_generate` returns a huge `b64_json` that bloats the conversation or hits client limits.

- Prefer a `url` response format if available.
- Request a smaller `size` or fewer images (`n`).
- Save the decoded image to disk via the client and pass a path instead of inlining base64.

## Server won't start / no tools discovered

- Confirm Node 18+ and the correct `args` path (`openai.mjs` or `dist/index.js`).
- Check the host's MCP logs for spawn errors.
- Ensure the file is readable and the path is absolute.

## Timeouts

- Long reasoning calls (`o3`) may exceed `OPENAI_TIMEOUT_MS` (default 60000). Increase it.
- Network/proxy issues → verify `OPENAI_API_BASE_URL`.

## Unexpectedly high spend

- Audit which models agents are calling; pin to `gpt-4o-mini` / `text-embedding-3-small` defaults.
- Ensure `max_tokens` / `max_output_tokens` are set everywhere.
- Look for retry/loop patterns making repeated paid calls.
- Set a dashboard spend cap as a backstop.

## Still stuck?

- Re-read [03 — Tools reference](03-tools-reference.md) for exact input schemas.
- Check the official reference below for the latest model names and parameters.

> Verification needed: confirm error codes, model availability, and image response options with <https://platform.openai.com/docs/api-reference>.
