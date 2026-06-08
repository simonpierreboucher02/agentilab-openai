import { z } from "zod";

/**
 * Input schema for the OpenAI Models endpoint. When `model` is provided, the
 * single model is retrieved (GET /models/{model}); otherwise all available
 * models are listed (GET /models).
 */
export const modelsInputSchema = z.object({
  model: z
    .string()
    .min(1)
    .optional()
    .describe(
      "Optional model id to retrieve a single model (e.g. 'gpt-4o-mini'). Omit to list all models.",
    ),
});

export type ModelsInput = z.infer<typeof modelsInputSchema>;
export const modelsInputRawShape = modelsInputSchema.shape;
