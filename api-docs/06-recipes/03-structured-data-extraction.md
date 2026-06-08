---
title: Recipe — Structured Data Extraction
description: Extract reliable typed JSON from unstructured text using Structured Outputs (json_schema).
---

# Recipe: Structured Data Extraction

Turn messy text into validated JSON that always matches your schema, using **Structured Outputs** (`response_format: json_schema`, `strict: true`).

## Python

```python
import os, json
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

schema = {
    "name": "contact_record",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "name": {"type": "string"},
            "company": {"type": ["string", "null"]},
            "email": {"type": ["string", "null"]},
            "phone": {"type": ["string", "null"]},
            "interests": {"type": "array", "items": {"type": "string"}},
            "priority": {"type": "string", "enum": ["low", "medium", "high"]},
        },
        "required": ["name", "company", "email", "phone", "interests", "priority"],
        "additionalProperties": False,
    },
}

text = """
Hi, I'm Maria Gomez from Northwind Tech. Reach me at maria@northwind.io.
We're very interested in your analytics and security products — this is urgent.
"""

r = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[
        {"role": "system", "content": "Extract a contact record from the message."},
        {"role": "user", "content": text},
    ],
    response_format={"type": "json_schema", "json_schema": schema},
    max_tokens=200,
)

data = json.loads(r.choices[0].message.content)
print(json.dumps(data, indent=2))
```

Output:

```json
{
  "name": "Maria Gomez",
  "company": "Northwind Tech",
  "email": "maria@northwind.io",
  "phone": null,
  "interests": ["analytics", "security"],
  "priority": "high"
}
```

## Key rules for reliable schemas

- `strict: true` + `additionalProperties: false`.
- **Every** property must be in `required` (use a `["string","null"]` union for optional fields).
- Use `enum` to constrain to known values.
- Keep nesting shallow when possible.

## TypeScript with Zod helper

```typescript
import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const Contact = z.object({
  name: z.string(),
  company: z.string().nullable(),
  email: z.string().nullable(),
  interests: z.array(z.string()),
  priority: z.enum(["low", "medium", "high"]),
});

const r = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Bob from Acme, bob@acme.com, wants pricing. urgent" }],
  response_format: zodResponseFormat(Contact, "contact"),
  max_tokens: 200,
});

const data = Contact.parse(JSON.parse(r.choices[0].message.content!));
console.log(data);
```

## Responses API variant

```python
r = client.responses.create(
    model="gpt-4o-mini",
    input=text,
    text={"format": {"type": "json_schema", "name": "contact_record",
                     "strict": True, "schema": schema["schema"]}},
    max_output_tokens=200,
)
print(r.output_text)
```

## Batch extraction (many records, cheap)

For thousands of documents, build a JSONL of requests and use the **Batch API** (~50% off) — see `06-recipes/06-batch-processing.md`.

## Cost notes

- `gpt-4o-mini` handles most extraction well.
- Cap `max_tokens` to just above your expected JSON size.
- Structured outputs avoid retry loops from malformed JSON — saving tokens.
