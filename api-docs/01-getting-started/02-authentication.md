---
title: Authentication
description: Authenticate to the OpenAI API with a Bearer token and optional org/project headers, in the SDK and raw HTTP.
---

# Authentication

## Bearer token

Every request includes:

```
Authorization: Bearer <OPENAI_API_KEY>
```

### Raw HTTP

```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"ping"}],"max_tokens":5}'
```

### Python SDK

```python
import os
from openai import OpenAI

# Reads OPENAI_API_KEY automatically if you omit api_key
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
```

### Node SDK

```javascript
import OpenAI from "openai";

// Reads process.env.OPENAI_API_KEY automatically if you omit apiKey
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
```

## Organization & project scoping

Optional headers attribute usage and enforce access:

| Header | Value | Use |
|--------|-------|-----|
| `OpenAI-Organization` | `org_...` | Pick which org to bill if you belong to several |
| `OpenAI-Project` | `proj_...` | Scope to a project (recommended for isolation) |

### SDK

```python
client = OpenAI(
    api_key=os.environ["OPENAI_API_KEY"],
    organization=os.environ.get("OPENAI_ORG_ID"),
    project=os.environ.get("OPENAI_PROJECT_ID"),
)
```

```javascript
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  organization: process.env.OPENAI_ORG_ID,
  project: process.env.OPENAI_PROJECT_ID,
});
```

### Raw HTTP

```bash
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "OpenAI-Organization: $OPENAI_ORG_ID" \
  -H "OpenAI-Project: $OPENAI_PROJECT_ID"
```

## Project-scoped keys

Create keys tied to a specific project. They can only access that project's resources and have their own rate limits and budgets — the safest default for production apps.

## Security rules

- **Backend only.** Never put the key in browser/mobile code. Proxy through your server.
- **Env vars / secret managers.** Not source files.
- **Rotate** on leak; revoke unused keys.
- One key per app/environment so you can revoke surgically.

See `05-production-patterns/04-security-and-keys.md`.

## Common auth errors

| Error | Cause |
|-------|-------|
| `401 invalid_api_key` | Wrong, revoked, or missing key |
| `401` with org mismatch | Key not part of the specified org |
| `429 insufficient_quota` | Valid key but no credits/billing |
