import { z } from "zod";
import { modelField, temperatureField } from "./common.js";

/** A single chat message. Content is accepted as a string. */
const messageSchema = z.object({
  role: z
    .enum(["system", "user", "assistant", "tool", "developer"])
    .describe("Message role: system, user, assistant, tool, or developer."),
  content: z.string().describe("Message text content."),
});

/**
 * Input schema for the OpenAI Chat Completions endpoint (POST /chat/completions).
 * Extra fields are passed through to the API verbatim.
 */
export const chatInputSchema = z
  .object({
    model: modelField(
      "gpt-4o-mini",
      "Chat model id, e.g. 'gpt-4o-mini' (cheap default), 'gpt-4o', 'gpt-4.1', 'gpt-5', 'o3'.",
    ),
    messages: z
      .array(messageSchema)
      .min(1, "at least one message is required")
      .describe("Conversation messages, in order. At least one is required."),
    temperature: temperatureField(),
    max_tokens: z.coerce
      .number()
      .int("max_tokens must be an integer")
      .min(1, "max_tokens must be >= 1")
      .optional()
      .describe("Maximum number of tokens to generate. Optional."),
    top_p: z.coerce
      .number()
      .min(0)
      .max(1)
      .optional()
      .describe("Nucleus sampling probability mass 0-1. Optional."),
    n: z.coerce
      .number()
      .int()
      .min(1)
      .optional()
      .describe("Number of completions to generate. Optional."),
    stop: z
      .union([z.string(), z.array(z.string())])
      .optional()
      .describe("Stop sequence(s). Optional."),
    response_format: z
      .unknown()
      .optional()
      .describe(
        "Response format object, e.g. { type: 'json_object' } or a json_schema spec. Optional.",
      ),
    tools: z
      .array(z.unknown())
      .optional()
      .describe("Tool/function definitions for tool calling. Optional."),
  })
  .passthrough();

export type ChatInput = z.infer<typeof chatInputSchema>;
export const chatInputRawShape = chatInputSchema.shape;
