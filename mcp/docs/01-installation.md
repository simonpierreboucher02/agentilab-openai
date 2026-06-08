# 01 — Installation

This page explains how to install the **OpenAI MCP server** from AgentiLab. There is **no `git clone`**; install via `curl`.

## Prerequisites

- **Node.js 18+** (the prebuilt bundle and the built source both run on Node).
- An **OpenAI API key** (`sk-...`) with billing enabled. Get one at <https://platform.openai.com/api-keys>.
- An MCP-capable client (Claude Desktop, Claude Code, or your own MCP host).

## Option A — Prebuilt single-file bundle (recommended)

The prebuilt bundle is a self-contained `.mjs` that needs only Node.

```bash
# Download into your project / tools directory
curl -fsSL https://www.agentilab.ai/prebuilt/openai.mjs -o openai.mjs

# Smoke-test (it will wait on stdio; Ctrl-C to exit)
OPENAI_API_KEY="your_api_key_here" node openai.mjs
```

Point your MCP client at it:

```json
{
  "mcpServers": {
    "openai": {
      "command": "node",
      "args": ["/absolute/path/to/openai.mjs"],
      "env": { "OPENAI_API_KEY": "your_api_key_here" }
    }
  }
}
```

## Option B — From source (build script)

Use this if you want the full TypeScript source and a `dist/index.js` build.

```bash
curl -fsSL https://www.agentilab.ai/fetch/openai/install.sh | bash
```

The installer will:

1. Fetch the OpenAI MCP source into a local directory.
2. Install dependencies.
3. Build the TypeScript into `dist/index.js`.

Then configure your client with `args: ["dist/index.js"]` (use the absolute path).

> **Security note:** review any script before piping it to `bash`. You can download `install.sh` first, read it, then run it.

## Verifying the install

A correctly installed server:

- Starts and waits silently on **stdio** (it is not an HTTP server).
- Lists 7 tools when the MCP client performs tool discovery (`openai_chat`, `openai_responses`, `openai_embeddings`, `openai_image_generate`, `openai_moderations`, `openai_models`, `openai_request`).
- Fails fast with a clear error if `OPENAI_API_KEY` is unset.

Quick free check (no billed call) — list models:

```json
{ "tool": "openai_models", "arguments": {} }
```

## Updating

Re-run the same `curl` command to fetch the latest prebuilt bundle, or re-run `install.sh` to rebuild from source.

## Next steps

- [02 — Configuration](02-configuration.md)
- [03 — Tools reference](03-tools-reference.md)

> Verification needed: confirm minimum Node version and installer behavior with <https://platform.openai.com/docs/api-reference>.
