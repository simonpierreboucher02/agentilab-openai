// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { OpenAIClient } from "../openai-client.js";
import {
  requestInputSchema,
  requestInputRawShape,
} from "../schemas/request.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "Generic OpenAI request — call ANY OpenAI v1 endpoint not covered by a dedicated tool.",
  "Provide `path` (segment after the base URL), optional `method` (default 'POST'), and optional",
  "`body`. The Authorization header is added automatically. Examples:",
  "POST 'audio/speech' { model:'tts-1', input:'hello', voice:'alloy' };",
  "POST 'audio/transcriptions' (multipart not supported here);",
  "GET 'files'; POST 'fine_tuning/jobs' { model, training_file };",
  "GET 'batches'; POST 'vector_stores' { name }. Use a dedicated tool when one exists.",
].join(" ");

export async function handleRequest(client: OpenAIClient, args: unknown) {
  try {
    const params = validateInput(requestInputSchema, args, "openai_request");
    const result = await client.requestEndpoint({
      method: params.method,
      path: params.path,
      ...(params.body !== undefined ? { body: params.body } : {}),
    });
    return toToolContent(result, `${params.method} "${params.path}"`);
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: OpenAIClient): void {
  server.registerTool(
    "openai_request",
    { description: DESCRIPTION, inputSchema: requestInputRawShape },
    (args: unknown) => handleRequest(client, args),
  );
}
