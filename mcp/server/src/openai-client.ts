/**
 * Typed HTTP client for the OpenAI API.
 *
 * Wraps the documented v1 endpoints using the global `fetch`. Each request is
 * wrapped with a timeout and a retry policy. Non-2xx responses (or bodies
 * carrying an `error` object) are converted into typed errors via `mapHttpError`.
 *
 * Auth model (important): OpenAI authenticates via an `Authorization: Bearer
 * <key>` HEADER (NOT a query-string parameter). All data endpoints use POST
 * with a JSON body; `models` listing uses GET. Optional `OpenAI-Organization`
 * and `OpenAI-Project` headers are sent when configured.
 *
 * Error semantics: OpenAI returns errors as `{"error":{"message","type",
 * "param","code"}}`. We check `!response.ok` first; we also treat a 2xx body
 * that nonetheless carries a top-level `error` object as an error.
 */

import type { Config } from "./config.js";
import {
  mapHttpError,
  OpenAITimeoutError,
  OpenAIError,
} from "./errors.js";
import { logger } from "./logger.js";
import { withTimeout } from "./utils/timeout.js";
import { withRetry } from "./utils/retry.js";

/* -------------------------------------------------------------------------- */
/* Request/response types                                                      */
/* -------------------------------------------------------------------------- */

/** A JSON request body. Kept broad since the tool layer validates shapes. */
export type JsonBody = Record<string, unknown>;

export type HttpMethod = "GET" | "POST";

export interface GenericRequestParams {
  /** HTTP method (defaults to POST). */
  method?: HttpMethod;
  /** Endpoint path after the base URL, e.g. "audio/speech" or "files". */
  path: string;
  /** JSON request body (POST only). */
  body?: JsonBody;
}

/**
 * OpenAI responses are JSON objects (or, for listings, an object whose `data`
 * field is an array). We keep response types broad (`unknown`) and pass results
 * through untouched, since the tool layer serializes them verbatim for the agent.
 */
export type OpenAIRecord = Record<string, unknown>;

/* -------------------------------------------------------------------------- */
/* Client                                                                      */
/* -------------------------------------------------------------------------- */

export class OpenAIClient {
  private readonly cfg: Config;

  constructor(cfg: Config) {
    this.cfg = cfg;
  }

  /** Chat completions: POST /chat/completions. */
  chat(body: JsonBody): Promise<unknown> {
    return this.request<unknown>("POST", "/chat/completions", body);
  }

  /** Responses API: POST /responses. */
  responses(body: JsonBody): Promise<unknown> {
    return this.request<unknown>("POST", "/responses", body);
  }

  /** Embeddings: POST /embeddings. */
  embeddings(body: JsonBody): Promise<unknown> {
    return this.request<unknown>("POST", "/embeddings", body);
  }

  /** Image generation: POST /images/generations. */
  imageGenerate(body: JsonBody): Promise<unknown> {
    return this.request<unknown>("POST", "/images/generations", body);
  }

  /** Moderations: POST /moderations. */
  moderations(body: JsonBody): Promise<unknown> {
    return this.request<unknown>("POST", "/moderations", body);
  }

  /** List available models: GET /models. */
  models(): Promise<unknown> {
    return this.request<unknown>("GET", "/models");
  }

  /** Retrieve a single model: GET /models/{id}. */
  model(id: string): Promise<unknown> {
    const safe = encodeURIComponent(id);
    return this.request<unknown>("GET", `/models/${safe}`);
  }

  /**
   * Generic passthrough to ANY OpenAI endpoint not covered by a dedicated
   * method (e.g. /audio/speech, /audio/transcriptions, /files,
   * /fine_tuning/jobs, /batches, /vector_stores). `path` is the segment after
   * the base URL; a leading slash and an optional leading "v1/" are stripped.
   */
  requestEndpoint(p: GenericRequestParams): Promise<unknown> {
    const method = p.method ?? "POST";
    const path = "/" + p.path.replace(/^\/+/, "").replace(/^v1\//, "");
    return this.request<unknown>(method, path, p.body);
  }

  /* ----------------------------- internals ------------------------------- */

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.cfg.apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (this.cfg.org) {
      headers["OpenAI-Organization"] = this.cfg.org;
    }
    if (this.cfg.project) {
      headers["OpenAI-Project"] = this.cfg.project;
    }
    return headers;
  }

  private async request<T>(
    method: HttpMethod,
    path: string,
    body?: JsonBody,
  ): Promise<T> {
    const url = `${this.cfg.baseUrl}${path}`;
    const headers = this.buildHeaders();
    const serializedBody =
      method === "POST" && body !== undefined ? JSON.stringify(body) : undefined;

    return withRetry(
      async () => {
        logger.debug("openai request", { method, path });

        let response: Response;
        try {
          response = await withTimeout(
            `openai ${method} ${path}`,
            this.cfg.timeoutMs,
            (signal) =>
              fetch(url, {
                method,
                signal,
                headers,
                ...(serializedBody !== undefined ? { body: serializedBody } : {}),
              }),
          );
        } catch (err) {
          if (err instanceof OpenAIError) {
            throw err;
          }
          // AbortError from the timeout helper, or a network failure.
          if (err instanceof Error && err.name === "AbortError") {
            throw new OpenAITimeoutError(
              `Request to ${path} timed out after ${this.cfg.timeoutMs}ms.`,
              { cause: err },
            );
          }
          throw new OpenAIError(
            `Network error contacting OpenAI ${path}: ${
              err instanceof Error ? err.message : String(err)
            }`,
            "network_error",
            { cause: err },
          );
        }

        const parsed = await this.parseBody(response);

        // 1) Non-2xx → map to a typed HTTP error.
        if (!response.ok) {
          throw mapHttpError(response.status, parsed);
        }

        // 2) Error-in-200: a body carrying a top-level `error` object.
        if (
          parsed &&
          typeof parsed === "object" &&
          !Array.isArray(parsed) &&
          (parsed as Record<string, unknown>).error
        ) {
          throw mapHttpError(response.status, parsed);
        }

        logger.debug("openai response", { method, path, status: response.status });
        return parsed as T;
      },
      {
        maxRetries: this.cfg.maxRetries,
        isRetryable: (err) =>
          err instanceof OpenAIError &&
          (err.code === "rate_limit_error" ||
            err.code === "server_error" ||
            err.code === "timeout_error" ||
            err.code === "network_error"),
      },
    );
  }

  private async parseBody(response: Response): Promise<unknown> {
    const text = await response.text();
    if (text.length === 0) {
      return undefined;
    }
    try {
      return JSON.parse(text);
    } catch {
      // Non-JSON body (rare); surface the raw text so error mapping can use it.
      return text;
    }
  }
}
