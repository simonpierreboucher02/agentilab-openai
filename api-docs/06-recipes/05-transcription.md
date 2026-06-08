---
title: Recipe — Audio Transcription
description: Transcribe audio to text with Whisper, including timestamps and long-file handling.
---

# Recipe: Audio Transcription

Convert an audio file to text with `whisper-1` (or `gpt-4o-transcribe`).

## Python (basic)

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"], timeout=120)

with open("interview.mp3", "rb") as f:
    text = client.audio.transcriptions.create(
        model="whisper-1",
        file=f,
        response_format="text",
        language="en",        # hint improves accuracy
    )
print(text)
```

## With timestamps (segments)

```python
with open("interview.mp3", "rb") as f:
    result = client.audio.transcriptions.create(
        model="whisper-1",
        file=f,
        response_format="verbose_json",
        timestamp_granularities=["segment"],
    )

for seg in result.segments:
    start, end = seg["start"], seg["end"]
    print(f"[{start:6.1f} -> {end:6.1f}] {seg['text'].strip()}")
```

## Generate subtitles (SRT)

```python
with open("video_audio.mp3", "rb") as f:
    srt = client.audio.transcriptions.create(
        model="whisper-1", file=f, response_format="srt",
    )
open("captions.srt", "w").write(srt)
```

## Node

```javascript
import OpenAI from "openai";
import fs from "node:fs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 120000 });

const text = await client.audio.transcriptions.create({
  model: "whisper-1",
  file: fs.createReadStream("interview.mp3"),
  response_format: "text",
});
console.log(text);
```

## curl

```bash
curl https://api.openai.com/v1/audio/transcriptions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -F model="whisper-1" \
  -F file="@interview.mp3" \
  -F response_format="text"
```

## Long files: split before upload

There is a per-file size limit (commonly 25 MB). Split long audio into chunks (e.g. with `ffmpeg` or `pydub`) and concatenate transcripts.

```python
from pydub import AudioSegment

audio = AudioSegment.from_file("long.mp3")
chunk_ms = 10 * 60 * 1000  # 10-minute chunks
parts = []
for i in range(0, len(audio), chunk_ms):
    seg = audio[i:i + chunk_ms]
    path = f"chunk_{i//chunk_ms}.mp3"
    seg.export(path, format="mp3")
    with open(path, "rb") as f:
        parts.append(client.audio.transcriptions.create(
            model="whisper-1", file=f, response_format="text"))
full = "\n".join(parts)
print(full)
```

## Translate to English

```python
with open("french.mp3", "rb") as f:
    english = client.audio.translations.create(
        model="whisper-1", file=f, response_format="text",
    )
print(english)
```

## Post-process with a chat model

```python
summary = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[
        {"role": "system", "content": "Summarize the transcript into 5 bullet points."},
        {"role": "user", "content": full},
    ],
    max_tokens=300,
).choices[0].message.content
print(summary)
```

## Cost notes

- Transcription bills per minute of audio; compress/trim silence first.
- Provide `language` to avoid wasted retries from misdetection.
- Summarizing with `gpt-4o-mini` afterward is cheap.

> Verification needed: confirm file-size limit and supported formats at https://platform.openai.com/docs/api-reference/audio
