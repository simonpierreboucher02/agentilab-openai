// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { OpenAIClient } from "../openai-client.js";
import {
  modelsInputSchema,
  modelsInputRawShape,
} from "../schemas/models.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "List available OpenAI models (GET /models) or retrieve a single one (GET /models/{id}).",
  "Omit `model` to list all models your key can access; provide `model` (e.g. 'gpt-4o-mini')",
  "to retrieve that model's metadata. This endpoint is FREE.",
].join(" ");

export async function handleModels(client: OpenAIClient, args: unknown) {
  try {
    const params = validateInput(modelsInputSchema, args, "openai_models");
    const result = params.model
      ? await client.model(params.model)
      : await client.models();
    return toToolContent(result, params.model ? `model "${params.model}"` : "models list");
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: OpenAIClient): void {
  server.registerTool(
    "openai_models",
    {
      description: DESCRIPTION,
      inputSchema: modelsInputRawShape,
    },
    (args: unknown) => handleModels(client, args),
  );
}
