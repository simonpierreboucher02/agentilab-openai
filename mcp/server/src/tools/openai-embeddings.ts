// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { OpenAIClient, JsonBody } from "../openai-client.js";
import {
  embeddingsInputSchema,
  embeddingsInputRawShape,
} from "../schemas/embeddings.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "Create vector embeddings via OpenAI's Embeddings API (POST /embeddings). Provide `model`",
  "(default 'text-embedding-3-small', 1536 dims) and `input` (a string or array of strings).",
  "NOTE: the response contains the full embedding vectors, which can be very large; pass",
  "`dimensions` to reduce vector size (text-embedding-3-* only), or `encoding_format: 'base64'`.",
  "COST NOTE: this makes a real, BILLED API call.",
].join(" ");

export async function handleEmbeddings(client: OpenAIClient, args: unknown) {
  try {
    const params = validateInput(embeddingsInputSchema, args, "openai_embeddings");
    const result = await client.embeddings(params as unknown as JsonBody);
    return toToolContent(result, `model "${params.model}"`);
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: OpenAIClient): void {
  server.registerTool(
    "openai_embeddings",
    {
      description: DESCRIPTION,
      inputSchema: embeddingsInputRawShape,
    },
    (args: unknown) => handleEmbeddings(client, args),
  );
}
