---
title: All Endpoints Catalog
description: Complete catalog of OpenAI API endpoints — method, path, and purpose.
---

# All Endpoints — Complete Catalog

Base URL: `https://api.openai.com/v1`. All require `Authorization: Bearer <OPENAI_API_KEY>`.

## Text generation

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/chat/completions` | Chat / text generation (classic) |
| POST | `/responses` | Unified Responses API (recommended) |
| GET | `/responses/{id}` | Retrieve a stored response |
| DELETE | `/responses/{id}` | Delete a stored response |
| GET | `/responses/{id}/input_items` | List input items of a response |

## Embeddings

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/embeddings` | Create embedding vectors |

## Images

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/images/generations` | Generate images from text |
| POST | `/images/edits` | Edit/inpaint an image (multipart) |
| POST | `/images/variations` | Image variations (multipart) |

## Audio

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/audio/speech` | Text-to-speech (returns binary) |
| POST | `/audio/transcriptions` | Speech-to-text, same language (multipart) |
| POST | `/audio/translations` | Speech-to-English text (multipart) |

## Moderation

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/moderations` | Content safety classification (free) |

## Models

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/models` | List available models |
| GET | `/models/{model}` | Retrieve a model |
| DELETE | `/models/{model}` | Delete a fine-tuned model |

## Files

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/files` | Upload a file (multipart) |
| GET | `/files` | List files |
| GET | `/files/{id}` | Retrieve file metadata |
| GET | `/files/{id}/content` | Download file content |
| DELETE | `/files/{id}` | Delete a file |

## Fine-tuning

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/fine_tuning/jobs` | Create a fine-tuning job |
| GET | `/fine_tuning/jobs` | List jobs |
| GET | `/fine_tuning/jobs/{id}` | Retrieve a job |
| POST | `/fine_tuning/jobs/{id}/cancel` | Cancel a job |
| GET | `/fine_tuning/jobs/{id}/events` | List training events |
| GET | `/fine_tuning/jobs/{id}/checkpoints` | List checkpoints |

## Batch

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/batches` | Create a batch (async, ~50% off) |
| GET | `/batches` | List batches |
| GET | `/batches/{id}` | Retrieve a batch |
| POST | `/batches/{id}/cancel` | Cancel a batch |

## Vector stores

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/vector_stores` | Create a vector store |
| GET | `/vector_stores` | List stores |
| GET | `/vector_stores/{id}` | Retrieve a store |
| POST | `/vector_stores/{id}` | Modify a store |
| DELETE | `/vector_stores/{id}` | Delete a store |
| POST | `/vector_stores/{id}/files` | Attach a file |
| GET | `/vector_stores/{id}/files` | List files in store |
| DELETE | `/vector_stores/{id}/files/{file_id}` | Detach a file |
| POST | `/vector_stores/{id}/file_batches` | Attach a batch of files |
| POST | `/vector_stores/{id}/search` | Similarity search |

## Other (mention)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/organization/usage/*` | Usage/billing data (admin keys) |
| POST | `/uploads` | Multipart large-file uploads |
| POST | `/realtime/*` | Realtime audio/text sessions (WebSocket/WebRTC) |

> Verification needed: endpoint set evolves; confirm the full list at https://platform.openai.com/docs/api-reference
