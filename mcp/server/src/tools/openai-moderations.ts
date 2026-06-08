// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { OpenAIClient, JsonBody } from "../openai-client.js";
import {
  moderationsInputSchema,
  moderationsInputRawShape,
} from "../schemas/moderations.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "Classify text for policy violations via OpenAI's Moderations API (POST /moderations).",
  "Provide `input` (a string or array of strings); `model` defaults to 'omni-moderation-latest'.",
  "Returns a `results` array with `flagged`, per-category booleans, and `category_scores`.",
  "This endpoint is FREE.",
].join(" ");

export async function handleModerations(client: OpenAIClient, args: unknown) {
  try {
    const params = validateInput(
      moderationsInputSchema,
      args,
      "openai_moderations",
    );
    const result = await client.moderations(params as unknown as JsonBody);
    return toToolContent(result, `model "${params.model}"`);
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: OpenAIClient): void {
  server.registerTool(
    "openai_moderations",
    {
      description: DESCRIPTION,
      inputSchema: moderationsInputRawShape,
    },
    (args: unknown) => handleModerations(client, args),
  );
}
