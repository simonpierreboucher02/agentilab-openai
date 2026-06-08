---
title: MCP Server Integration
description: Expose the OpenAI API to agents via an MCP server with seven tools — chat, responses, embeddings, image generation, moderations, models, and raw request.
---

# MCP Server Integration

The **Model Context Protocol (MCP)** lets agents (Claude Code, Claude Desktop, and other MCP clients) call tools through a standard interface. AgentiLab ships an OpenAI MCP server so agents can use OpenAI without writing HTTP code.

## Tools exposed

| Tool | Wraps | Purpose |
|------|-------|---------|
| `openai_chat` | `/chat/completions` | Chat completion |
| `openai_responses` | `/responses` | Unified Responses API |
| `openai_embeddings` | `/embeddings` | Create embedding vectors |
| `openai_image_generate` | `/images/generations` | Generate an image |
| `openai_moderations` | `/moderations` | Free content safety check |
| `openai_models` | `/models` | List/inspect models |
| `openai_request` | any path | Escape hatch: raw `{method, path, body}` |

## Architecture

```mermaid
flowchart LR
    A[MCP client / agent] -->|MCP stdio| B[OpenAI MCP server]
    B -->|Bearer key from env| C[api.openai.com/v1]
```

The server reads `OPENAI_API_KEY` from its environment — the agent never sees the key.

## Install

Use the prebuilt binary (no build step) or run `install.sh`. See the bundled `mcp/` folder in this docs package.

### Option A — prebuilt

```bash
# Download/copy the prebuilt server, then make it executable
chmod +x ./mcp/openai-mcp-server
```

### Option B — install.sh

```bash
cd mcp
./install.sh          # installs deps and builds/links the server
```

## Configure (Claude Desktop / Claude Code)

Add to your MCP client config (e.g. `claude_desktop_config.json` or project `.mcp.json`). Pass the key via `env` — never inline in a prompt.

```json
{
  "mcpServers": {
    "openai": {
      "command": "/absolute/path/to/mcp/openai-mcp-server",
      "env": {
        "OPENAI_API_KEY": "sk-...",
        "OPENAI_PROJECT_ID": "proj_..."
      }
    }
  }
}
```

If installed via npm/node:

```json
{
  "mcpServers": {
    "openai": {
      "command": "node",
      "args": ["/absolute/path/to/mcp/dist/index.js"],
      "env": { "OPENAI_API_KEY": "sk-..." }
    }
  }
}
```

## Using the tools

Once connected, an agent can call, for example:

- `openai_chat` with `{ "model": "gpt-4o-mini", "messages": [...], "max_tokens": 200 }`
- `openai_embeddings` with `{ "model": "text-embedding-3-small", "input": "..." }`
- `openai_moderations` with `{ "input": "..." }` (free)
- `openai_request` with `{ "method": "POST", "path": "/audio/speech", "body": {...} }` for anything not covered by a dedicated tool.

## Tool input schemas (reference)

```jsonc
// openai_chat
{ "model": "string", "messages": [{ "role": "string", "content": "string" }],
  "max_tokens": 256, "temperature": 0.7, "tools": [] }

// openai_responses
{ "model": "string", "input": "string|array", "instructions": "string",
  "max_output_tokens": 256, "tools": [] }

// openai_embeddings
{ "model": "text-embedding-3-small", "input": "string|array", "dimensions": 1536 }

// openai_image_generate
{ "model": "gpt-image-1", "prompt": "string", "size": "1024x1024", "n": 1 }

// openai_moderations
{ "model": "omni-moderation-latest", "input": "string|array" }

// openai_models
{ "id": "optional model id" }

// openai_request (escape hatch)
{ "method": "POST", "path": "/v1/...", "body": {} }
```

## Security & cost

- Key lives in the MCP server `env`, scoped to a project — rotate it like any secret.
- The server should enforce a default `max_tokens` and a cheap default model (`gpt-4o-mini`).
- Run `openai_moderations` (free) on agent-handled user content.

See `05-production-patterns/04-security-and-keys.md`. MCP spec: https://modelcontextprotocol.io
