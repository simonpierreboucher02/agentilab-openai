# 07 — Production Deployment

Guidance for running the OpenAI MCP server beyond a single developer laptop.

## Deployment modes

### stdio (default)

The server speaks MCP over **stdio**. The MCP host (Claude Desktop, Claude Code, your agent) spawns it as a subprocess. This is the simplest and recommended mode.

- One process per host session.
- Lifecycle managed by the host.
- No open ports, no inbound network surface.

### Container

For shared/headless deployments, run the server inside a container that your MCP host launches (or that wraps stdio over a transport you control).

```dockerfile
FROM node:20-slim
WORKDIR /app
# Prebuilt bundle
COPY openai.mjs ./
ENTRYPOINT ["node", "openai.mjs"]
```

Run with the key injected at runtime (never baked into the image):

```bash
docker run --rm -i \
  -e OPENAI_API_KEY \
  -e OPENAI_PROJECT \
  openai-mcp
```

The `-i` flag keeps stdin open for stdio MCP transport.

## Secrets

- Inject `OPENAI_API_KEY` from a secrets manager / orchestrator secret (Kubernetes Secret, Vault, cloud secret store).
- Do **not** bake keys into images, layers, or committed config.
- Use per-environment keys (dev/staging/prod) scoped via `OPENAI_PROJECT`.
- Rotate on a schedule and on suspected exposure.

## Cost & rate monitoring

Because every call is billed, monitoring is mandatory in production:

| Control | How |
|---------|-----|
| Hard spend cap | Set monthly **usage limits** in the OpenAI dashboard. |
| Per-project attribution | Set `OPENAI_PROJECT` so spend/limits are isolated. |
| Per-org attribution | Set `OPENAI_ORG` for multi-org accounts. |
| Token tracking | Log the `usage` block from each response into your metrics pipeline. |
| Rate-limit handling | Keep `OPENAI_MAX_RETRIES` sane; alert on sustained `429`. |
| Model governance | Pin allowed models; avoid letting agents pick `gpt-5`/`o3` freely. |

## Reliability

- Tune `OPENAI_TIMEOUT_MS` per workload (short for chat UIs, long for `o3`).
- `OPENAI_MAX_RETRIES` handles transient `429`/`5xx`. Set to `0` if a higher layer owns retries.
- Run multiple host sessions for concurrency; the server itself is stateless per request.

## Observability

- Ship logs to a central store; remember keys are redacted by the server.
- Track: request counts per tool, error codes, token usage, latency.
- Alert on `insufficient_quota` (billing) and spikes in expensive models.

## Org / project hygiene

```bash
export OPENAI_ORG="org-XXXXXXXX"
export OPENAI_PROJECT="proj_prod_XXXXXXXX"
```

Separate projects per environment make it trivial to revoke a leaked key or cap a runaway workload without affecting others.

## Next steps

- [04 — Security](04-security.md)
- [08 — Troubleshooting](08-troubleshooting.md)

> Verification needed: confirm dashboard limits and project semantics with <https://platform.openai.com/docs/api-reference>.
