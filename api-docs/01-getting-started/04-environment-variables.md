---
title: Environment Variables
description: Store and load your OpenAI API key from the environment across shells, Python, and Node.
---

# Environment Variables

Never hardcode your key. Load it from the environment.

## The standard variables

| Variable | Purpose |
|----------|---------|
| `OPENAI_API_KEY` | Your secret key (required) |
| `OPENAI_ORG_ID` | Organization id (optional) |
| `OPENAI_PROJECT_ID` | Project id (optional) |
| `OPENAI_BASE_URL` | Override base URL (proxies/gateways) |

Both official SDKs read `OPENAI_API_KEY` automatically.

## Shell (macOS / Linux)

```bash
export OPENAI_API_KEY="sk-..."
# persist:
echo 'export OPENAI_API_KEY="sk-..."' >> ~/.zshrc
```

## Windows PowerShell

```powershell
$env:OPENAI_API_KEY = "sk-..."
# persist:
setx OPENAI_API_KEY "sk-..."
```

## .env files (local dev)

Create `.env` (and add it to `.gitignore`):

```dotenv
OPENAI_API_KEY=sk-...
OPENAI_PROJECT_ID=proj_...
```

`.gitignore`:

```gitignore
.env
.env.local
```

### Python (python-dotenv)

```bash
pip install python-dotenv openai
```

```python
import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
```

### Node (dotenv)

```bash
npm install dotenv openai
```

```javascript
import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
```

## Fail fast if missing

```python
import os, sys
key = os.environ.get("OPENAI_API_KEY")
if not key:
    sys.exit("OPENAI_API_KEY is not set")
```

```javascript
if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY is not set");
}
```

## Production secrets

Use a secret manager (AWS Secrets Manager, GCP Secret Manager, Vault, Doppler, or your platform's env config) instead of `.env` files. Inject at deploy time.

## Custom base URL (gateways / Azure-style proxies)

```python
client = OpenAI(
    api_key=os.environ["OPENAI_API_KEY"],
    base_url=os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1"),
)
```
