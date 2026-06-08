import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OpenAIClient } from "../src/openai-client.js";
import {
  OpenAIAuthError,
  OpenAIError,
  OpenAIRateLimitError,
  OpenAITimeoutError,
} from "../src/errors.js";

const API_KEY = "sk-proj-secretKey1234567890ABCDEFGHIJKLMNOPQRSTUV";
const BASE_URL = "https://api.openai.com/v1";

const CONFIG = {
  apiKey: API_KEY,
  baseUrl: BASE_URL,
  timeoutMs: 50,
  maxRetries: 2,
} as const;

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const CHAT_RESPONSE = {
  id: "chatcmpl-123",
  model: "gpt-4o-mini",
  choices: [
    {
      message: { role: "assistant", content: "Hello there!" },
      finish_reason: "stop",
    },
  ],
  usage: { prompt_tokens: 5, completion_tokens: 3, total_tokens: 8 },
};

describe("OpenAIClient", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("parses a successful chat completion (choices + usage)", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, CHAT_RESPONSE));

    const client = new OpenAIClient(CONFIG);
    const result = (await client.chat({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "hi" }],
    })) as typeof CHAT_RESPONSE;

    expect(result.id).toBe("chatcmpl-123");
    expect(result.choices[0]?.message.content).toBe("Hello there!");
    expect(result.usage.total_tokens).toBe(8);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends a POST with a JSON body and a Bearer Authorization header", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, CHAT_RESPONSE));

    const client = new OpenAIClient(CONFIG);
    await client.chat({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "hi" }],
    });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(init?.method).toBe("POST");

    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer ${API_KEY}`);
    expect(headers["Content-Type"]).toBe("application/json");

    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.model).toBe("gpt-4o-mini");
  });

  it("sends OpenAI-Organization and OpenAI-Project headers when configured", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, CHAT_RESPONSE));

    const client = new OpenAIClient({
      ...CONFIG,
      org: "org-abc",
      project: "proj-xyz",
    });
    await client.chat({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "hi" }],
    });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    const headers = init?.headers as Record<string, string>;
    expect(headers["OpenAI-Organization"]).toBe("org-abc");
    expect(headers["OpenAI-Project"]).toBe("proj-xyz");
  });

  it("maps HTTP 401 to OpenAIAuthError and never leaks the sk- key", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(401, {
        error: {
          message: `Incorrect API key provided: ${API_KEY}. You can find your API key at ...`,
          type: "invalid_request_error",
          param: null,
          code: "invalid_api_key",
        },
      }),
    );

    const client = new OpenAIClient(CONFIG);
    let captured: unknown;
    try {
      await client.chat({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: "hi" }],
      });
    } catch (err) {
      captured = err;
    }

    expect(captured).toBeInstanceOf(OpenAIAuthError);
    // The thrown error (and its serialized form) must never contain the key.
    const serialized = JSON.stringify({
      message: (captured as Error).message,
      stack: (captured as Error).stack,
      err: captured,
      details: (captured as OpenAIError).details,
    });
    expect(serialized).not.toContain(API_KEY);
  });

  it("retries HTTP 429 and throws OpenAIRateLimitError after maxRetries", async () => {
    const rateLimited = () =>
      jsonResponse(429, {
        error: { message: "Rate limit reached", type: "rate_limit_error" },
      });
    // maxRetries = 2 → initial attempt + 2 retries = 3 total calls.
    fetchMock
      .mockResolvedValueOnce(rateLimited())
      .mockResolvedValueOnce(rateLimited())
      .mockResolvedValueOnce(rateLimited());

    const client = new OpenAIClient(CONFIG);
    await expect(
      client.chat({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: "hi" }],
      }),
    ).rejects.toBeInstanceOf(OpenAIRateLimitError);
    expect(fetchMock).toHaveBeenCalledTimes(CONFIG.maxRetries + 1);
  });

  it("throws OpenAITimeoutError when the request aborts", async () => {
    fetchMock.mockImplementation((_url: string, init: RequestInit) => {
      return new Promise((_resolve, reject) => {
        const signal = init?.signal;
        if (signal) {
          signal.addEventListener("abort", () => {
            const err = new Error("aborted");
            err.name = "AbortError";
            reject(err);
          });
        }
      });
    });

    const client = new OpenAIClient({ ...CONFIG, maxRetries: 0 });
    await expect(
      client.chat({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: "hi" }],
      }),
    ).rejects.toBeInstanceOf(OpenAITimeoutError);
  });

  it("parses an embeddings response and reaches the /embeddings path", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        object: "list",
        data: [{ object: "embedding", index: 0, embedding: [0.1, 0.2, 0.3] }],
        model: "text-embedding-3-small",
        usage: { prompt_tokens: 1, total_tokens: 1 },
      }),
    );

    const client = new OpenAIClient(CONFIG);
    await client.embeddings({ model: "text-embedding-3-small", input: "hi" });

    const calledUrl = String(fetchMock.mock.calls[0]?.[0]);
    expect(calledUrl).toBe(`${BASE_URL}/embeddings`);
  });

  it("lists models via GET (no body)", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        object: "list",
        data: [{ id: "gpt-4o-mini", object: "model", owned_by: "openai" }],
      }),
    );

    const client = new OpenAIClient(CONFIG);
    await client.models();

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(init?.method).toBe("GET");
    expect(init?.body).toBeUndefined();
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(`${BASE_URL}/models`);
  });

  it("treats a 2xx body carrying an `error` object as an error", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        error: { message: "something went wrong", type: "server_error" },
      }),
    );

    const client = new OpenAIClient({ ...CONFIG, maxRetries: 0 });
    await expect(
      client.chat({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: "hi" }],
      }),
    ).rejects.toBeInstanceOf(OpenAIError);
  });
});
