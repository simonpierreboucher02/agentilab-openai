// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { OpenAIClient, JsonBody } from "../openai-client.js";
import {
  imageGenerateInputSchema,
  imageGenerateInputRawShape,
} from "../schemas/image-generate.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "Generate image(s) from a text prompt via OpenAI's Image API (POST /images/generations).",
  "Provide `prompt`; optionally `model` (default 'gpt-image-1'), `size` (e.g. '1024x1024'),",
  "`n` (count, default 1), and `quality`. Returns a `data` array of images, each with a",
  "`b64_json` (base64 PNG) or `url` field. COST NOTE: this makes a real, BILLED API call.",
].join(" ");

export async function handleImageGenerate(client: OpenAIClient, args: unknown) {
  try {
    const params = validateInput(
      imageGenerateInputSchema,
      args,
      "openai_image_generate",
    );
    const result = await client.imageGenerate(params as unknown as JsonBody);
    return toToolContent(result, `model "${params.model}"`);
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: OpenAIClient): void {
  server.registerTool(
    "openai_image_generate",
    {
      description: DESCRIPTION,
      inputSchema: imageGenerateInputRawShape,
    },
    (args: unknown) => handleImageGenerate(client, args),
  );
}
