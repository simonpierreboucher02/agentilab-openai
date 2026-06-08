import { z } from "zod";
import { modelField } from "./common.js";

/**
 * Input schema for the OpenAI Moderations endpoint (POST /moderations).
 * `input` accepts a single string or an array of strings. This endpoint is free.
 */
export const moderationsInputSchema = z.object({
  input: z
    .union([z.string(), z.array(z.string()).min(1, "input array must not be empty")])
    .describe("Text to classify: a single string or an array of strings. Required."),
  model: modelField(
    "omni-moderation-latest",
    "Moderation model id, e.g. 'omni-moderation-latest'.",
  ),
});

export type ModerationsInput = z.infer<typeof moderationsInputSchema>;
export const moderationsInputRawShape = moderationsInputSchema.shape;
