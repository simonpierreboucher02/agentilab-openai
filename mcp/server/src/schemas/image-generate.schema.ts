import { z } from "zod";
import { modelField } from "./common.js";

/**
 * Input schema for the OpenAI Image Generation endpoint
 * (POST /images/generations).
 */
export const imageGenerateInputSchema = z.object({
  prompt: z
    .string()
    .min(1, "prompt is required")
    .describe("Text description of the image(s) to generate. Required."),
  model: modelField("gpt-image-1", "Image model id, e.g. 'gpt-image-1'."),
  size: z
    .string()
    .optional()
    .describe("Image dimensions, e.g. '1024x1024', '1536x1024', '1024x1536', 'auto'. Optional."),
  n: z.coerce
    .number()
    .int("n must be an integer")
    .min(1, "n must be >= 1")
    .default(1)
    .describe("Number of images to generate (default 1)."),
  quality: z
    .string()
    .optional()
    .describe("Rendering quality, e.g. 'low', 'medium', 'high', 'auto'. Optional."),
});

export type ImageGenerateInput = z.infer<typeof imageGenerateInputSchema>;
export const imageGenerateInputRawShape = imageGenerateInputSchema.shape;
