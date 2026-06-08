# 04 — Security

The OpenAI MCP server handles a **secret API key** that maps directly to **spend** on your account. Treat it accordingly.

## Key handling

- **Source:** the key is read **only** from `OPENAI_API_KEY` in the environment.
- **Never an argument:** no tool accepts the key as input. An agent cannot (and must not) pass a key in a tool call.
- **Never returned:** the key is never included in any tool result, success or error.

## Redaction

The server redacts secrets before anything is logged or surfaced:

- `Bearer <token>` strings are replaced with `Bearer ***`.
- Anything matching the `sk-...` key pattern is replaced with `sk-***`.
- The `Authorization` header is **never logged**, at any `LOG_LEVEL` (including `debug`).

This means even with verbose logging enabled, your key does not leak into terminal output, log files, or error messages relayed to the model.

## Logging discipline

| Item | Logged? |
|------|---------|
| `Authorization` header | **Never** |
| Other request headers | Sanitized |
| Request path / method | Yes (no secrets) |
| Request body | At `debug` only, with key-like strings redacted |
| Errors | Yes, with secrets redacted |

## Treat outputs as untrusted

- Model output may contain prompt-injection payloads, fake instructions, or malicious links. **Do not execute** returned shell commands, code, or URLs without review.
- Moderation results indicate policy risk but are not a guarantee; apply your own judgment for sensitive actions.
- When embedding/searching user-supplied documents, remember those documents can attempt to manipulate the agent.

## Operational recommendations

- Inject `OPENAI_API_KEY` from a secrets manager (1Password, Vault, cloud secret store) rather than committing it to JSON.
- Scope keys with **projects** (`OPENAI_PROJECT`) so you can rotate/revoke narrowly and track spend.
- Set spending limits in the OpenAI dashboard as a hard backstop against runaway cost.
- Rotate keys periodically and immediately if one is exposed.
- Keep `claude_desktop_config.json` and any `.env` files out of version control.

## What the server does NOT do

- It does not phone home anywhere except `OPENAI_API_BASE_URL`.
- It does not persist your key to disk.
- It does not echo the key in tool descriptions or schemas.

## Next steps

- [05 — Error handling](05-error-handling.md)
- [07 — Production deployment](07-production-deployment.md)

> Verification needed: confirm key formats and project scoping with <https://platform.openai.com/docs/api-reference>.
