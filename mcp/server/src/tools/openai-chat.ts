// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { OpenAIClient, JsonBody } from "../openai-client.js";
import { chatInputSchema, chatInputRawShape } from "../schemas/chat.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "Generate a chat completion via OpenAI's Chat Completions API (POST /chat/completions).",
  "Provide `model` (default 'gpt-4o-mini') and `messages` (a list of {role, content}).",
  "Supports temperature, max_tokens, top_p, n, stop, response_format, and tools.",
  "Returns the model's choices and token usage. COST NOTE: this makes a real, BILLED API call;",
  "prefer cheap models like 'gpt-4o-mini' and set max_tokens when only a short reply is needed.",
].join(" ");

/**
 * Pure tool handler — validates input, calls the client, and returns MCP tool
 * content. Exported for testing.
 */
export async function handleChat(client: OpenAIClient, args: unknown) {
  try {
    const params = validateInput(chatInputSchema, args, "openai_chat");
    const result = await client.chat(params as unknown as JsonBody);
    return toToolContent(result, `model "${params.model}"`);
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: OpenAIClient): void {
  server.registerTool(
    "openai_chat",
    {
      description: DESCRIPTION,
      inputSchema: chatInputRawShape,
    },
    (args: unknown) => handleChat(client, args),
  );
}
