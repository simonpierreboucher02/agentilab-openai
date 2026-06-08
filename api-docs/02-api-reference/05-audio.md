---
title: Audio API
description: Reference for /audio/speech (TTS, binary), /audio/transcriptions, and /audio/translations (multipart).
---

# Audio API

| Endpoint | Direction | Body | Returns |
|----------|-----------|------|---------|
| `POST /audio/speech` | Text → speech | JSON | **Binary audio** |
| `POST /audio/transcriptions` | Speech → text (same language) | multipart | JSON text |
| `POST /audio/translations` | Speech → English text | multipart | JSON text |

## Text-to-Speech — `POST /audio/speech`

Returns **binary audio** (not JSON).

### Parameters

| Param | Type | Notes |
|-------|------|-------|
| `model` | string | `tts-1`, `tts-1-hd`, `gpt-4o-mini-tts` |
| `input` | string | **Required.** Text to speak |
| `voice` | string | e.g. `alloy`, `echo`, `fable`, `onyx`, `nova`, `shimmer` |
| `response_format` | string | `mp3` (default), `opus`, `aac`, `flac`, `wav`, `pcm` |
| `speed` | number | 0.25–4.0 |

### Python

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

resp = client.audio.speech.create(
    model="tts-1",
    voice="alloy",
    input="Hello from the OpenAI audio API.",
    response_format="mp3",
)
resp.stream_to_file("speech.mp3")
print("wrote speech.mp3")
```

### curl (note `--output` for binary)

```bash
curl https://api.openai.com/v1/audio/speech \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"tts-1","voice":"alloy","input":"Hello there.","response_format":"mp3"}' \
  --output speech.mp3
```

### Node

```javascript
import OpenAI from "openai";
import fs from "node:fs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const resp = await client.audio.speech.create({
  model: "tts-1",
  voice: "nova",
  input: "Hello from Node.",
});
const buf = Buffer.from(await resp.arrayBuffer());
fs.writeFileSync("speech.mp3", buf);
```

## Transcription — `POST /audio/transcriptions`

Multipart upload of an audio file; returns text in the **same language**.

### Parameters

| Param | Type | Notes |
|-------|------|-------|
| `model` | string | `whisper-1`, `gpt-4o-transcribe` |
| `file` | file | **Required.** Audio (mp3, wav, m4a, webm, ...) |
| `language` | string | ISO code hint (improves accuracy) |
| `prompt` | string | Bias toward terms/spelling |
| `response_format` | string | `json` (default), `text`, `srt`, `verbose_json`, `vtt` |
| `temperature` | number | Sampling |

### Python

```python
with open("meeting.mp3", "rb") as f:
    r = client.audio.transcriptions.create(
        model="whisper-1",
        file=f,
        response_format="text",
    )
print(r)
```

### curl

```bash
curl https://api.openai.com/v1/audio/transcriptions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -F model="whisper-1" \
  -F file="@meeting.mp3" \
  -F response_format="text"
```

### Timestamps (verbose_json)

```python
with open("meeting.mp3", "rb") as f:
    r = client.audio.transcriptions.create(
        model="whisper-1", file=f,
        response_format="verbose_json",
        timestamp_granularities=["segment"],
    )
for seg in r.segments:
    print(f"[{seg['start']:.1f}-{seg['end']:.1f}] {seg['text']}")
```

## Translation — `POST /audio/translations`

Transcribes any-language audio into **English** text.

```python
with open("french_audio.mp3", "rb") as f:
    r = client.audio.translations.create(
        model="whisper-1", file=f, response_format="text",
    )
print(r)  # English
```

```bash
curl https://api.openai.com/v1/audio/translations \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -F model="whisper-1" \
  -F file="@french_audio.mp3"
```

## Cost tips

- TTS billed per input character; transcription per minute/token.
- Compress/trim audio before upload; respect the file-size limit (typically 25 MB — split larger files).
- Use `tts-1` over `tts-1-hd` unless you need HD quality.

> Verification needed: confirm voices, formats, and file-size limits at https://platform.openai.com/docs/api-reference/audio
