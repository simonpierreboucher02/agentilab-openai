---
title: Create an Account & API Key
description: How to sign up, set up billing, and generate an OpenAI API key.
---

# Create an Account & API Key

## 1. Create a platform account

Go to https://platform.openai.com and sign up (or sign in). The **API platform** account is separate from a ChatGPT subscription — having ChatGPT Plus does **not** grant API credits.

## 2. Set up billing

API usage is pay-as-you-go. Add a payment method and (recommended) prepay credits or set a budget:

- Billing: https://platform.openai.com/account/billing
- Set **usage limits** and **budget alerts** to avoid surprise spend.

> Without credits/billing, requests fail with `429 insufficient_quota`.

## 3. Create an API key

1. Open https://platform.openai.com/api-keys
2. Click **Create new secret key**.
3. (Recommended) Scope it to a **project** so you can track and revoke per project.
4. Copy the key immediately — it is shown **only once** (`sk-...`).

## 4. (Optional) Organizations & projects

If you belong to multiple organizations or run multiple apps, create separate **projects**. Each project can have its own keys, rate limits, and budgets. Pass `OpenAI-Project` / `OpenAI-Organization` headers (or set them in the SDK) to scope requests.

## 5. Store the key safely

- Put it in an environment variable, never in source code.
- Never commit it to git or ship it in frontend bundles.
- Rotate keys periodically and on suspected leaks.

```bash
export OPENAI_API_KEY="sk-..."
```

See `04-environment-variables.md` and `05-production-patterns/04-security-and-keys.md`.

## 6. Verify it works

```bash
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY" | head -c 200
```

A JSON list of models confirms the key is valid.

## Key safety checklist

- [ ] Billing set up, budget alert configured
- [ ] Key stored in env var / secret manager
- [ ] Key scoped to a project
- [ ] Not committed to git (add to `.gitignore`)
- [ ] Backend-only — never in the browser
