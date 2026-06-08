# 02 — Configuration

The OpenAI MCP server is configured **entirely through environment variables**. Nothing sensitive is passed as a tool argument.

## Environment variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | **Yes** | — | Secret API key (`sk-...`). The server refuses to start meaningful calls without it. |
| `OPENAI_API_BASE_URL` | No | `https://api.openai.com/v1` | Base URL. Override for a proxy or compatible gateway. |
| `OPENAI_ORG` | No | — | Sent as the `OpenAI-Organization` header. Use to attribute usage to a specific org. |
| `OPENAI_PROJECT` | No | — | Sent as the `OpenAI-Project` header. Use to attribute usage/limits to a specific project. |
| `OPENAI_TIMEOUT_MS` | No | `60000` | Per-request timeout in milliseconds. |
| `OPENAI_MAX_RETRIES` | No | `3` | Automatic retries on `429` and `5xx` with exponential backoff. |
| `LOG_LEVEL` | No | `info` | One of `debug`, `info`, `warn`, `error`. Keys are redacted at every level. |

### Organization & project headers

If your account has multiple organizations or projects, set both so usage, rate limits, and billing land in the right place:

```bash
export OPENAI_ORG="org-XXXXXXXX"
export OPENAI_PROJECT="proj_XXXXXXXX"
```

These translate to request headers:

```
OpenAI-Organization: org-XXXXXXXX
OpenAI-Project: proj_XXXXXXXX
```

## Per-client configuration

### Claude Desktop

`claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "openai": {
      "command": "node",
      "args": ["/absolute/path/to/dist/index.js"],
      "env": {
        "OPENAI_API_KEY": "your_api_key_here",
        "OPENAI_PROJECT": "proj_XXXXXXXX",
        "OPENAI_MAX_RETRIES": "3"
      }
    }
  }
}
```

### Claude Code

```bash
claude mcp add openai -- node /absolute/path/to/dist/index.js
```

Then export the environment variables in the shell that launches Claude Code, or add them to the MCP entry's `env`.

### Generic MCP host

Any host that can spawn a stdio subprocess works. Provide:

- **command**: `node`
- **args**: path to `openai.mjs` (prebuilt) or `dist/index.js` (source)
- **env**: at minimum `OPENAI_API_KEY`

## Configuration tips

- Prefer injecting `OPENAI_API_KEY` from a secrets manager rather than hardcoding it in JSON.
- Lower `OPENAI_TIMEOUT_MS` for interactive UIs; raise it for long reasoning calls (`o3`).
- Set `OPENAI_MAX_RETRIES=0` if you want to handle `429` quota errors yourself instead of auto-retrying.
- Use `LOG_LEVEL=debug` only when diagnosing; it is verbose (but still redacts keys).

## Next steps

- [03 — Tools reference](03-tools-reference.md)
- [04 — Security](04-security.md)

> Verification needed: confirm header names and org/project formats with <https://platform.openai.com/docs/api-reference>.
