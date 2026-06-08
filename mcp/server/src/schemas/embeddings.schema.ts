import { z } from "zod";
import { modelField } from "./common.js";

/**
 * Input schema for the OpenAI Embeddings endpoint (POST /embeddings). `input`
 * accepts a single string or an array of strings.
 */
export const embeddingsInputSchema = z.object({
  model: modelField(
    "text-embedding-3-small",
    "Embedding model id, e.g. 'text-embedding-3-small' (1536 dims, cheap default) or 'text-embedding-3-large' (3072 dims).",
  ),
  input: z
    .union([z.string(), z.array(z.string()).min(1, "input array must not be empty")])
    .describe("Text to embed: a single string or an array of strings. Required."),
  dimensions: z.coerce
    .number()
    .int("dimensions must be an integer")
    .min(1, "dimensions must be >= 1")
    .optional()
    .describe(
      "Reduce the output embedding dimensionality (text-embedding-3-* only). Optional.",
    ),
  encoding_format: z
    .enum(["float", "base64"])
    .optional()
    .describe("Format of the returned embeddings: 'float' (default) or 'base64'. Optional."),
});

export type EmbeddingsInput = z.infer<typeof embeddingsInputSchema>;
export const embeddingsInputRawShape = embeddingsInputSchema.shape;
