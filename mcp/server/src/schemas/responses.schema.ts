import { z } from "zod";
import { modelField, temperatureField } from "./common.js";

/**
 * Input schema for the OpenAI Responses endpoint (POST /responses). `input`
 * accepts either a plain string or a structured array of input items. Extra
 * fields are passed through to the API verbatim.
 */
export const responsesInputSchema = z
  .object({
    model: modelField(
      "gpt-4o-mini",
      "Model id, e.g. 'gpt-4o-mini' (cheap default), 'gpt-4.1', 'gpt-5', 'o3'.",
    ),
    input: z
      .union([z.string(), z.array(z.unknown())])
      .describe(
        "Input: a plain text string, or an array of structured input items. Required.",
      ),
    instructions: z
      .string()
      .optional()
      .describe("System-style instructions that steer the model. Optional."),
    max_output_tokens: z.coerce
      .number()
      .int("max_output_tokens must be an integer")
      .min(1, "max_output_tokens must be >= 1")
      .optional()
      .describe("Maximum number of output tokens to generate. Optional."),
    temperature: temperatureField(),
    tools: z
      .array(z.unknown())
      .optional()
      .describe("Tool/function definitions for tool calling. Optional."),
  })
  .passthrough();

export type ResponsesInput = z.infer<typeof responsesInputSchema>;
export const responsesInputRawShape = responsesInputSchema.shape;
