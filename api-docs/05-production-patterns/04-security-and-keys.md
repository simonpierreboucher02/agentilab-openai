---
title: Security & API Keys
description: Protect your OpenAI key with a backend proxy, secret management, rotation, and org/project scoping.
---

# Security & API Keys

## Golden rule: keys live on the backend

```mermaid
flowchart LR
    A[Browser / mobile] -->|your auth token| B[Your backend]
    B -->|OPENAI_API_KEY| C[OpenAI]
    style A fill:#fdd
    style B fill:#dfd
```

Never ship `OPENAI_API_KEY` to a browser, mobile app, or any client you don't control. Bundled frontend env vars (Vite/CRA/Next public vars) are **public**. A leaked key can be used to drain your account.

## Backend proxy

Route all OpenAI calls through your server, which:

1. Authenticates **your** user (session/JWT).
2. Validates and moderates input.
3. Enforces per-user quotas and `max_tokens`.
4. Adds the OpenAI key server-side.

See `03-code-examples/05-node-express-backend.md`.

## Secret management

| Environment | Where to store the key |
|-------------|------------------------|
| Local dev | `.env` (git-ignored) or shell env |
| CI | Encrypted CI secrets |
| Production | Secret manager (AWS/GCP/Vault/Doppler), injected at deploy |

Never commit keys. Add to `.gitignore`:

```gitignore
.env
.env.*
```

## If a key leaks

1. **Revoke it immediately** in the dashboard.
2. Create a new key (scoped to a project).
3. Roll it out via your secret manager.
4. Review usage/billing for abuse; set/lower limits.

## Key hygiene

- **One key per app/environment** — revoke surgically.
- **Project-scoped keys** — limit blast radius; per-project budgets and limits.
- **Rotate periodically** and on staff changes.
- **Least privilege** — separate admin keys (for usage/billing endpoints) from runtime keys.

## Org & project scoping

```python
client = OpenAI(
    api_key=os.environ["OPENAI_API_KEY"],
    organization=os.environ.get("OPENAI_ORG_ID"),
    project=os.environ.get("OPENAI_PROJECT_ID"),
)
```

Scoping attributes spend correctly and lets you cap/limit per project. Pre-leak this is convenience; post-leak it limits damage.

## Detecting accidental commits

```bash
git log -p | grep -E "sk-[A-Za-z0-9]" || echo "no obvious keys in history"
```

Use pre-commit hooks / secret scanners (gitleaks, trufflehog) to block key commits.

## Abuse protection

- Run free `/moderations` on user content.
- Rate-limit per user, not just per IP.
- Cap `max_tokens` and conversation length.
- Set hard **usage limits** and **budget alerts** in the dashboard as a backstop.

## Checklist

- [ ] Key never in frontend
- [ ] Backend proxy with auth
- [ ] Key in secret manager / env, git-ignored
- [ ] Project-scoped key
- [ ] Rotation plan + revoke-on-leak runbook
- [ ] Secret scanner in CI
- [ ] Usage limits + budget alerts
