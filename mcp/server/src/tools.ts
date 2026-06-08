/**
 * Barrel module for all OpenAI MCP tools.
 *
 * Each tool module exports:
 *   - `handle<Name>(client, args)` — a pure, testable handler that validates
 *     input, calls the OpenAI client, and returns MCP tool content (or a
 *     redacted `toToolError` result on failure).
 *   - `register(server, client)` — binds the tool onto an McpServer instance.
 *
 * Import the pure handlers from here for unit testing, and the `register`
 * functions (via ./server.ts) when assembling the live server.
 */

export {
  handleChat,
  register as registerChat,
} from "./tools/openai-chat.js";
export {
  handleResponses,
  register as registerResponses,
} from "./tools/openai-responses.js";
export {
  handleEmbeddings,
  register as registerEmbeddings,
} from "./tools/openai-embeddings.js";
export {
  handleImageGenerate,
  register as registerImageGenerate,
} from "./tools/openai-image-generate.js";
export {
  handleModerations,
  register as registerModerations,
} from "./tools/openai-moderations.js";
export {
  handleModels,
  register as registerModels,
} from "./tools/openai-models.js";
export {
  handleRequest,
  register as registerRequest,
} from "./tools/openai-request.js";
