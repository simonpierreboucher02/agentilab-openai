---
title: Recipe — Image Generation
description: Generate and save images, with prompt tips and cost awareness.
---

# Recipe: Image Generation

Generate an image from a prompt and save it to disk.

## Python (gpt-image-1, base64)

```python
import os, base64
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"], timeout=120)

def generate(prompt, out="image.png", size="1024x1024"):
    r = client.images.generate(
        model="gpt-image-1",
        prompt=prompt,
        size=size,
        n=1,          # keep at 1 to control cost
    )
    with open(out, "wb") as f:
        f.write(base64.b64decode(r.data[0].b64_json))
    print("saved", out)

generate("A flat-design illustration of a robot watering a plant, pastel palette")
```

## Python (dall-e-3, URL)

```python
r = client.images.generate(
    model="dall-e-3",
    prompt="An isometric cozy coffee shop, soft lighting, detailed",
    size="1024x1024",
    quality="standard",
    response_format="url",
    n=1,
)
print("Download promptly (URL expires):", r.data[0].url)
```

## Node

```javascript
import OpenAI from "openai";
import fs from "node:fs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 120000 });

const r = await client.images.generate({
  model: "gpt-image-1",
  prompt: "A minimalist mountain logo, two colors, vector",
  size: "1024x1024",
  n: 1,
});
fs.writeFileSync("logo.png", Buffer.from(r.data[0].b64_json, "base64"));
```

## Editing with a mask (inpainting)

```python
r = client.images.edit(
    model="gpt-image-1",
    image=open("photo.png", "rb"),
    mask=open("mask.png", "rb"),     # transparent regions get replaced
    prompt="Replace the sky with a dramatic sunset",
    size="1024x1024",
)
open("edited.png", "wb").write(base64.b64decode(r.data[0].b64_json))
```

## Prompt tips

| Want | Include in prompt |
|------|-------------------|
| Style | "flat design", "watercolor", "photorealistic", "isometric" |
| Composition | "centered", "close-up", "wide shot" |
| Palette | "pastel", "monochrome", "two colors" |
| Use case | "logo", "icon", "banner", "avatar" |
| Cleanliness | "minimal", "no text", "white background" |

Be specific; iterate on one image rather than generating many.

## Error handling

```python
from openai import BadRequestError
try:
    generate("...prompt...")
except BadRequestError as e:
    # prompts can be rejected by safety; surface the message
    print("Rejected:", e.message)
```

## Cost notes

- Images bill **per image**; larger sizes and higher quality cost more.
- Keep `n=1` and refine the prompt instead of batch-generating.
- dall-e-3 URLs expire — download immediately.
- Generation can be slow; set a generous client timeout.

> Verification needed: confirm supported sizes/quality per model and per-image pricing at https://platform.openai.com/docs/api-reference/images and https://openai.com/api/pricing
