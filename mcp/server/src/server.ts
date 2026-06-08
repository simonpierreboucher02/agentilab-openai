/**
 * MCP server assembly.
 *
 * NOTE: MCP SDK import paths may differ by @modelcontextprotocol/sdk version;
 * adjust imports if your installed version differs.
 *
 * Tool-module convention (followed by src/tools/*):
 *   Each tool module exports a `register(server: McpServer, client: OpenAIClient)`
 *   function that registers exactly one tool on the provided server instance.
 *   This file imports those `register` functions and invokes each one.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { OpenAIClient } from "./openai-client.js";
import { logger } from "./logger.js";

import { register as registerChat } from "./tools/openai-chat.js";
import { register as registerResponses } from "./tools/openai-responses.js";
import { register as registerEmbeddings } from "./tools/openai-embeddings.js";
import { register as registerImageGenerate } from "./tools/openai-image-generate.js";
import { register as registerModerations } from "./tools/openai-moderations.js";
import { register as registerModels } from "./tools/openai-models.js";
import { register as registerRequest } from "./tools/openai-request.js";

export const SERVER_NAME = "openai-mcp";
export const SERVER_VERSION = "1.0.0";

/**
 * Create and configure an {@link McpServer} with all OpenAI tools registered
 * against the supplied client.
 */
export function createServer(client: OpenAIClient): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  // Each register() attaches one tool to the server.
  registerChat(server, client);
  registerResponses(server, client);
  registerEmbeddings(server, client);
  registerImageGenerate(server, client);
  registerModerations(server, client);
  registerModels(server, client);
  registerRequest(server, client);

  logger.info("tools registered", {
    server: SERVER_NAME,
    version: SERVER_VERSION,
    tools: [
      "openai_chat",
      "openai_responses",
      "openai_embeddings",
      "openai_image_generate",
      "openai_moderations",
      "openai_models",
      "openai_request",
    ],
  });

  return server;
}
