// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { OpenAIClient, JsonBody } from "../openai-client.js";
import {
  responsesInputSchema,
  responsesInputRawShape,
} from "../schemas/responses.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "Generate a response via OpenAI's Responses API (POST /responses) — the newer, stateful",
  "alternative to chat completions. Provide `model` (default 'gpt-4o-mini') and `input` (a string",
  "or structured input array), plus optional `instructions`, `max_output_tokens`, `temperature`,",
  "and `tools`. Returns the response object including `output` and `output_text`.",
  "COST NOTE: this makes a real, BILLED API call; prefer cheap models and bound max_output_tokens.",
].join(" ");

export async function handleResponses(client: OpenAIClient, args: unknown) {
  try {
    const params = validateInput(responsesInputSchema, args, "openai_responses");
    const result = await client.responses(params as unknown as JsonBody);
    return toToolContent(result, `model "${params.model}"`);
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: OpenAIClient): void {
  server.registerTool(
    "openai_responses",
    {
      description: DESCRIPTION,
      inputSchema: responsesInputRawShape,
    },
    (args: unknown) => handleResponses(client, args),
  );
}
