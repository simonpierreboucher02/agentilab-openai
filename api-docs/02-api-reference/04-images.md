---
title: Images API
description: Reference for /images/generations, /images/edits, and /images/variations — generate and edit images from text.
---

# Images API

Generate and edit images with `gpt-image-1` or `dall-e-3`.

| Endpoint | Purpose |
|----------|---------|
| `POST /images/generations` | Create images from a text prompt |
| `POST /images/edits` | Edit/inpaint an existing image (multipart) |
| `POST /images/variations` | Variations of an input image (multipart; `dall-e-2`) |

## Generations — `POST /images/generations`

### Parameters

| Param | Type | Notes |
|-------|------|-------|
| `model` | string | `gpt-image-1` or `dall-e-3` |
| `prompt` | string | **Required.** Description |
| `size` | string | e.g. `1024x1024`, `1536x1024`, `1024x1536` (model-dependent) |
| `quality` | string | e.g. `low`/`medium`/`high` (gpt-image-1) or `standard`/`hd` (dall-e-3) |
| `n` | int | Number of images (cost multiplies) |
| `response_format` | string | `url` or `b64_json` (dall-e); gpt-image-1 returns base64 |
| `background` | string | `transparent`/`opaque`/`auto` (gpt-image-1) |

> Verification needed: confirm supported sizes/quality values per model at https://platform.openai.com/docs/api-reference/images

### Python

```python
import os, base64
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

r = client.images.generate(
    model="gpt-image-1",
    prompt="A minimalist logo of a fox, flat vector, orange on white",
    size="1024x1024",
    n=1,
)
img_b64 = r.data[0].b64_json
with open("fox.png", "wb") as f:
    f.write(base64.b64decode(img_b64))
print("saved fox.png")
```

### dall-e-3 returning a URL

```python
r = client.images.generate(
    model="dall-e-3",
    prompt="A cozy cabin in snowy pines, digital art",
    size="1024x1024",
    quality="standard",
    response_format="url",
    n=1,
)
print(r.data[0].url)
```

### curl

```bash
curl https://api.openai.com/v1/images/generations \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-image-1",
    "prompt": "A minimalist fox logo, flat vector",
    "size": "1024x1024",
    "n": 1
  }'
```

## Edits — `POST /images/edits`

Multipart upload: an image (and optional mask). The model edits where the mask is transparent.

```python
r = client.images.edit(
    model="gpt-image-1",
    image=open("room.png", "rb"),
    mask=open("mask.png", "rb"),   # transparent areas get edited
    prompt="Add a large window with ocean view",
    size="1024x1024",
)
import base64
open("edited.png", "wb").write(base64.b64decode(r.data[0].b64_json))
```

```bash
curl https://api.openai.com/v1/images/edits \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -F model="gpt-image-1" \
  -F image="@room.png" \
  -F mask="@mask.png" \
  -F prompt="Add a large window with ocean view" \
  -F size="1024x1024"
```

## Variations — `POST /images/variations`

```python
r = client.images.create_variation(
    model="dall-e-2",
    image=open("logo.png", "rb"),
    n=2,
    size="512x512",
)
for i, d in enumerate(r.data):
    print(i, d.url)
```

## Node example

```javascript
import OpenAI from "openai";
import fs from "node:fs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const r = await client.images.generate({
  model: "gpt-image-1",
  prompt: "A watercolor mountain landscape",
  size: "1024x1024",
  n: 1,
});
fs.writeFileSync("mountain.png", Buffer.from(r.data[0].b64_json, "base64"));
```

## Cost tips

- Billed **per image**; higher quality and larger sizes cost more.
- `n > 1` multiplies cost — generate one, iterate the prompt.
- URLs from `dall-e-3` expire — download promptly.

> Official reference: https://platform.openai.com/docs/api-reference/images
