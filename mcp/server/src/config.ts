/**
 * Configuration loading for the OpenAI MCP server.
 *
 * Reads runtime configuration from environment variables. `loadConfig()` throws
 * a clear error when the required `OPENAI_API_KEY` is missing so that startup
 * fails fast with an actionable message.
 */

export type Config = {
  apiKey: string;
  baseUrl: string;
  org?: string;
  project?: string;
  timeoutMs: number;
  maxRetries: number;
};

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_TIMEOUT_MS = 60000;
const DEFAULT_MAX_RETRIES = 3;

/**
 * Parse a non-negative integer from an environment variable, falling back to a
 * default when unset or invalid (non-numeric / negative).
 */
function parseIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) {
    throw new Error(
      `Invalid value for ${name}: "${raw}". Expected a non-negative integer.`,
    );
  }
  return parsed;
}

/**
 * Load and validate configuration from the process environment.
 *
 * @throws Error when `OPENAI_API_KEY` is missing/empty.
 */
export function loadConfig(): Config {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "Missing required environment variable OPENAI_API_KEY. " +
        "Set it to your OpenAI API key (see .env.example).",
    );
  }

  const baseUrlRaw = process.env.OPENAI_API_BASE_URL?.trim();
  const baseUrl =
    baseUrlRaw && baseUrlRaw.length > 0 ? baseUrlRaw : DEFAULT_BASE_URL;
  // Normalize: strip a single trailing slash so endpoint joins are predictable.
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, "");

  const org = process.env.OPENAI_ORG?.trim();
  const project = process.env.OPENAI_PROJECT?.trim();

  return {
    apiKey,
    baseUrl: normalizedBaseUrl,
    ...(org && org.length > 0 ? { org } : {}),
    ...(project && project.length > 0 ? { project } : {}),
    timeoutMs: parseIntEnv("OPENAI_TIMEOUT_MS", DEFAULT_TIMEOUT_MS),
    maxRetries: parseIntEnv("OPENAI_MAX_RETRIES", DEFAULT_MAX_RETRIES),
  };
}
