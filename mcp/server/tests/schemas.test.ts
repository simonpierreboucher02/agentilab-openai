import { describe, expect, it } from "vitest";

import { chatInputSchema } from "../src/schemas/chat.schema.js";
import { responsesInputSchema } from "../src/schemas/responses.schema.js";
import { embeddingsInputSchema } from "../src/schemas/embeddings.schema.js";
import { imageGenerateInputSchema } from "../src/schemas/image-generate.schema.js";
import { moderationsInputSchema } from "../src/schemas/moderations.schema.js";
import { modelsInputSchema } from "../src/schemas/models.schema.js";
import { requestInputSchema } from "../src/schemas/request.schema.js";

describe("chatInputSchema", () => {
  it("defaults model to gpt-4o-mini", () => {
    const parsed = chatInputSchema.parse({
      messages: [{ role: "user", content: "hi" }],
    });
    expect(parsed.model).toBe("gpt-4o-mini");
  });

  it("requires at least one message", () => {
    expect(chatInputSchema.safeParse({}).success).toBe(false);
    expect(chatInputSchema.safeParse({ messages: [] }).success).toBe(false);
  });

  it("rejects an invalid role", () => {
    expect(
      chatInputSchema.safeParse({
        messages: [{ role: "robot", content: "hi" }],
      }).success,
    ).toBe(false);
  });

  it("passes through extra fields", () => {
    const parsed = chatInputSchema.parse({
      messages: [{ role: "user", content: "hi" }],
      seed: 42,
    });
    expect((parsed as Record<string, unknown>).seed).toBe(42);
  });
});

describe("responsesInputSchema", () => {
  it("defaults model to gpt-4o-mini and accepts a string input", () => {
    const parsed = responsesInputSchema.parse({ input: "hello" });
    expect(parsed.model).toBe("gpt-4o-mini");
    expect(parsed.input).toBe("hello");
  });

  it("accepts an array input", () => {
    const parsed = responsesInputSchema.parse({ input: [{ role: "user" }] });
    expect(Array.isArray(parsed.input)).toBe(true);
  });

  it("fails when input is missing", () => {
    expect(responsesInputSchema.safeParse({}).success).toBe(false);
  });
});

describe("embeddingsInputSchema", () => {
  it("defaults model to text-embedding-3-small", () => {
    const parsed = embeddingsInputSchema.parse({ input: "hi" });
    expect(parsed.model).toBe("text-embedding-3-small");
  });

  it("accepts an array of strings", () => {
    const parsed = embeddingsInputSchema.parse({ input: ["a", "b"] });
    expect(parsed.input).toEqual(["a", "b"]);
  });

  it("rejects an invalid encoding_format", () => {
    expect(
      embeddingsInputSchema.safeParse({ input: "hi", encoding_format: "xml" })
        .success,
    ).toBe(false);
  });

  it("fails when input is missing", () => {
    expect(embeddingsInputSchema.safeParse({}).success).toBe(false);
  });
});

describe("imageGenerateInputSchema", () => {
  it("defaults model to gpt-image-1 and n to 1", () => {
    const parsed = imageGenerateInputSchema.parse({ prompt: "a cat" });
    expect(parsed.model).toBe("gpt-image-1");
    expect(parsed.n).toBe(1);
  });

  it("fails when prompt is missing", () => {
    expect(imageGenerateInputSchema.safeParse({}).success).toBe(false);
  });
});

describe("moderationsInputSchema", () => {
  it("defaults model to omni-moderation-latest", () => {
    const parsed = moderationsInputSchema.parse({ input: "hello" });
    expect(parsed.model).toBe("omni-moderation-latest");
  });

  it("fails when input is missing", () => {
    expect(moderationsInputSchema.safeParse({}).success).toBe(false);
  });
});

describe("modelsInputSchema", () => {
  it("accepts an empty object (list mode)", () => {
    const parsed = modelsInputSchema.parse({});
    expect(parsed.model).toBeUndefined();
  });

  it("accepts a model id", () => {
    expect(modelsInputSchema.parse({ model: "gpt-4o-mini" }).model).toBe(
      "gpt-4o-mini",
    );
  });
});

describe("requestInputSchema", () => {
  it("defaults method to POST", () => {
    const parsed = requestInputSchema.parse({ path: "audio/speech" });
    expect(parsed.method).toBe("POST");
  });

  it("strips a leading slash and 'v1/' prefix", () => {
    expect(requestInputSchema.parse({ path: "/v1/files" }).path).toBe("files");
  });

  it("rejects a path with a query string", () => {
    expect(
      requestInputSchema.safeParse({ path: "files?limit=10" }).success,
    ).toBe(false);
  });

  it("fails when path is missing", () => {
    expect(requestInputSchema.safeParse({}).success).toBe(false);
  });
});
