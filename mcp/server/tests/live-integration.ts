/**
 * Gated LIVE integration test for the OpenAI MCP server.
 *
 * WARNING: This script makes REAL, BILLED calls to the OpenAI API. It is
 * intentionally NOT part of `npm test` so the default suite stays offline,
 * deterministic, and free. The calls here are kept TINY (max_tokens: 1, a
 * one-word embedding, a one-word moderation) to keep cost negligible. Run it
 * explicitly:
 *
 *     OPENAI_API_KEY=your_api_key_here npm run test:live
 *
 * Behavior:
 *   - If `OPENAI_API_KEY` is not set, it prints a skip notice and exits 0
 *     (so it is safe to wire into CI without a key).
 *   - With a key set, it runs cheap checks via the tool handlers (models, chat,
 *     embeddings, moderations), plus a validation-error check and a bad-key
 *     redaction check. Exits 1 on any failure.
 *
 * Run with tsx (no build needed): `npm run test:live`.
 */

import { loadConfig } from "../src/config.js";
import { OpenAIClient } from "../src/openai-client.js";
import {
  handleModels,
  handleChat,
  handleEmbeddings,
  handleModerations,
} from "../src/tools.js";

const KEY = process.env.OPENAI_API_KEY;

if (!KEY) {
  console.log(
    "test:live SKIPPED - OPENAI_API_KEY is not set. " +
      "Set it to run live API checks: OPENAI_API_KEY=your_api_key_here npm run test:live",
  );
  process.exit(0);
}

let pass = 0;
let fail = 0;

function ok(label: string, cond: boolean, detail = ""): void {
  if (cond) {
    console.log(`  [PASS] ${label} ${detail}`.trimEnd());
    pass++;
  } else {
    console.log(`  [FAIL] ${label} ${detail}`.trimEnd());
    fail++;
  }
}

function noLeak(label: string, payload: unknown): void {
  if (KEY && JSON.stringify(payload).includes(KEY)) {
    console.log(`  [FAIL] ${label}: API KEY LEAKED INTO OUTPUT`);
    fail++;
  }
}

function textOf(result: { content?: Array<{ text?: string }> }): string {
  return result?.content?.[0]?.text ?? "";
}

async function main(): Promise<void> {
  const cfg = loadConfig();
  const client = new OpenAIClient(cfg);

  console.log("\n=== 1) openai_models (free) ===");
  {
    const r = await handleModels(client, {});
    const t = textOf(r);
    ok("isError falsy", !r.isError);
    if (!r.isError) {
      const d = JSON.parse(t) as { data?: unknown[] };
      ok("data is array", Array.isArray(d.data), `(${d.data?.length ?? "n/a"})`);
    } else {
      ok("error path exercised", true, `(${t.slice(0, 80)})`);
    }
    noLeak("models", r);
  }

  console.log("\n=== 2) openai_chat (max_tokens: 1) ===");
  {
    const r = await handleChat(client, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "hi" }],
      max_tokens: 1,
    });
    const t = textOf(r);
    ok("isError falsy", !r.isError, `(${t.slice(0, 80)})`);
    noLeak("chat", r);
  }

  console.log("\n=== 3) openai_embeddings (one word) ===");
  {
    const r = await handleEmbeddings(client, {
      model: "text-embedding-3-small",
      input: "hi",
    });
    ok("isError falsy", !r.isError);
    noLeak("embeddings", r);
  }

  console.log("\n=== 4) openai_moderations (free) ===");
  {
    const r = await handleModerations(client, { input: "hello" });
    ok("isError falsy", !r.isError);
    noLeak("moderations", r);
  }

  console.log("\n=== 5) validation error (no API call) ===");
  {
    const r = await handleChat(client, {} as unknown as { messages: [] });
    ok("isError true on missing messages", r.isError === true);
    noLeak("validation-error", r);
  }

  console.log("\n=== 6) bad API key -> error, key redacted ===");
  {
    const bad = new OpenAIClient({
      ...cfg,
      apiKey: "sk-totally-invalid-key-0000000000",
      maxRetries: 0,
    });
    const r = await handleChat(bad, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "hi" }],
      max_tokens: 1,
    });
    const t = textOf(r);
    ok("isError true on bad key", r.isError === true);
    ok("invalid key redacted", !t.includes("sk-totally-invalid-key-0000000000"));
  }

  console.log(`\n======== RESULT: ${pass} passed, ${fail} failed ========`);
  process.exit(fail > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("live test crashed:", err?.message ?? err);
  process.exit(1);
});
