import { describe, expect, it, vi } from "vitest";

import {
  handleChat,
  handleEmbeddings,
  handleModels,
  handleModerations,
} from "../src/tools.js";
import type { OpenAIClient } from "../src/openai-client.js";

const API_KEY = "sk-proj-secretKey1234567890ABCDEFGHIJKLMNOPQRSTUV";

const CHAT_RESPONSE = {
  id: "chatcmpl-1",
  model: "gpt-4o-mini",
  choices: [
    { message: { role: "assistant", content: "Hi!" }, finish_reason: "stop" },
  ],
  usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
};

const EMBEDDINGS_RESPONSE = {
  object: "list",
  data: [{ object: "embedding", index: 0, embedding: [0.1, 0.2] }],
  model: "text-embedding-3-small",
};

const MODELS_RESPONSE = {
  object: "list",
  data: [{ id: "gpt-4o-mini", object: "model", owned_by: "openai" }],
};

const MODERATIONS_RESPONSE = {
  id: "modr-1",
  model: "omni-moderation-latest",
  results: [{ flagged: false, categories: {}, category_scores: {} }],
};

function mockClient(overrides: Partial<OpenAIClient> = {}): OpenAIClient {
  return {
    chat: vi.fn().mockResolvedValue(CHAT_RESPONSE),
    responses: vi.fn().mockResolvedValue({}),
    embeddings: vi.fn().mockResolvedValue(EMBEDDINGS_RESPONSE),
    imageGenerate: vi.fn().mockResolvedValue({ data: [] }),
    moderations: vi.fn().mockResolvedValue(MODERATIONS_RESPONSE),
    models: vi.fn().mockResolvedValue(MODELS_RESPONSE),
    model: vi.fn().mockResolvedValue({ id: "gpt-4o-mini", object: "model" }),
    requestEndpoint: vi.fn().mockResolvedValue({}),
    ...overrides,
  } as unknown as OpenAIClient;
}

describe("handleChat", () => {
  it("returns MCP text content on success", async () => {
    const client = mockClient();
    const result = await handleChat(client, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "hi" }],
    });

    expect(result.isError).toBeFalsy();
    expect(result.content[0]?.type).toBe("text");
    expect(result.content[0]?.text).toContain("Hi!");
    expect(client.chat).toHaveBeenCalledWith(
      expect.objectContaining({ model: "gpt-4o-mini" }),
    );
  });

  it("surfaces a validation error (isError true) for missing messages and does not call the client", async () => {
    const client = mockClient();
    const result = await handleChat(client, {} as never);

    expect(result.isError).toBe(true);
    expect(result.content[0]?.type).toBe("text");
    expect(client.chat).not.toHaveBeenCalled();
  });

  it("never includes the API key in tool output", async () => {
    const client = mockClient({
      chat: vi
        .fn()
        .mockRejectedValue(
          new Error(`boom with Authorization: Bearer ${API_KEY}`),
        ) as never,
    });

    const result = await handleChat(client, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "hi" }],
    });
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain(API_KEY);
  });
});

describe("handleEmbeddings", () => {
  it("returns MCP text content on success and forwards the default model", async () => {
    const client = mockClient();
    const result = await handleEmbeddings(client, { input: "hi" });

    expect(result.isError).toBeFalsy();
    expect(result.content[0]?.text).toContain("embedding");
    expect(client.embeddings).toHaveBeenCalledWith(
      expect.objectContaining({ model: "text-embedding-3-small", input: "hi" }),
    );
  });

  it("surfaces a validation error for missing input", async () => {
    const client = mockClient();
    const result = await handleEmbeddings(client, {} as never);

    expect(result.isError).toBe(true);
    expect(client.embeddings).not.toHaveBeenCalled();
  });
});

describe("handleModerations", () => {
  it("returns MCP text content on success", async () => {
    const client = mockClient();
    const result = await handleModerations(client, { input: "hello" });

    expect(result.isError).toBeFalsy();
    expect(result.content[0]?.text).toContain("flagged");
  });

  it("surfaces a validation error for missing input", async () => {
    const client = mockClient();
    const result = await handleModerations(client, {} as never);

    expect(result.isError).toBe(true);
    expect(client.moderations).not.toHaveBeenCalled();
  });
});

describe("handleModels", () => {
  it("lists models when no model id is given", async () => {
    const client = mockClient();
    const result = await handleModels(client, {});

    expect(result.isError).toBeFalsy();
    expect(result.content[0]?.text).toContain("gpt-4o-mini");
    expect(client.models).toHaveBeenCalledTimes(1);
    expect(client.model).not.toHaveBeenCalled();
  });

  it("retrieves a single model when a model id is given", async () => {
    const client = mockClient();
    const result = await handleModels(client, { model: "gpt-4o-mini" });

    expect(result.isError).toBeFalsy();
    expect(client.model).toHaveBeenCalledWith("gpt-4o-mini");
    expect(client.models).not.toHaveBeenCalled();
  });
});
