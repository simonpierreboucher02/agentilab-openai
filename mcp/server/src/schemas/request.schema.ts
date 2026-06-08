import { z } from "zod";

/**
 * Input schema for the generic OpenAI passthrough tool. Reaches ANY v1
 * endpoint. The path is validated to a safe shape (no protocol, query string,
 * or traversal) so only `${baseUrl}/<path>` can be called. A leading slash and
 * an optional leading "v1/" are stripped before validation.
 */
export const requestInputSchema = z.object({
  method: z
    .enum(["GET", "POST"])
    .default("POST")
    .describe("HTTP method: 'POST' (default) for most endpoints, 'GET' for retrieval/listing."),
  path: z
    .string()
    .min(1, "path is required")
    .max(200)
    .transform((s) => s.trim().replace(/^\/+/, "").replace(/^v1\//, ""))
    .refine((s) => /^[a-zA-Z0-9][a-zA-Z0-9/_.-]*$/.test(s), {
      message:
        "Invalid path. Use a v1 endpoint segment like 'audio/speech', 'files', 'fine_tuning/jobs', 'batches', or 'vector_stores' (no query string).",
    })
    .describe(
      "OpenAI v1 endpoint path after the base URL, e.g. 'audio/speech', 'audio/transcriptions', 'files', 'fine_tuning/jobs', 'batches', 'vector_stores'.",
    ),
  body: z
    .record(z.unknown())
    .optional()
    .describe("JSON request body for POST endpoints (e.g. { model: 'tts-1', input: 'hello', voice: 'alloy' }). Optional."),
});

export type RequestInput = z.infer<typeof requestInputSchema>;
export const requestInputRawShape = requestInputSchema.shape;
