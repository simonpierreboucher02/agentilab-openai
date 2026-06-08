---
title: Core Use Cases
description: Common applications built on the OpenAI API and which endpoints power them.
---

# Core Use Cases

## 1. Conversational assistants & chatbots
Use `/chat/completions` or `/responses` with a system prompt and conversation history. Stream tokens for a responsive UI.

- Endpoint: `/chat/completions`, `/responses`
- Models: `gpt-4o-mini` (cheap), `gpt-4.1`, `gpt-5`
- See: `06-recipes/01-simple-chatbot.md`

## 2. Retrieval-Augmented Generation (RAG)
Embed your documents, store vectors, retrieve relevant chunks at query time, and inject them into the prompt — or use OpenAI's managed `/vector_stores` + `file_search`.

- Endpoints: `/embeddings`, `/vector_stores`, `/responses`
- See: `04-agent-integrations/05-rag-with-embeddings.md`, `06-recipes/02-rag-pipeline.md`

## 3. Structured data extraction
Pull typed JSON out of unstructured text using **Structured Outputs** (`response_format: json_schema`).

- Endpoint: `/chat/completions`, `/responses`
- See: `06-recipes/03-structured-data-extraction.md`

## 4. Agents & tool use
Let the model call your functions (function/tool calling) or built-in tools (web search, file search, code interpreter via Responses API).

- Endpoints: `/chat/completions` (tools), `/responses` (built-in tools)
- See: `04-agent-integrations/02-function-tool-calling.md`

## 5. Semantic search & classification
Embed queries and items, compare with cosine similarity, or classify by nearest centroid.

- Endpoint: `/embeddings`

## 6. Content moderation
Screen user-generated content before display or before sending to a model. **Free.**

- Endpoint: `/moderations`

## 7. Image generation & editing
Create or edit images from text prompts.

- Endpoints: `/images/generations`, `/images/edits`, `/images/variations`
- See: `06-recipes/04-image-generation.md`

## 8. Voice: TTS and transcription
Convert text to natural speech, and audio to text.

- Endpoints: `/audio/speech`, `/audio/transcriptions`, `/audio/translations`
- See: `06-recipes/05-transcription.md`

## 9. Bulk / offline processing
Process thousands of prompts asynchronously at ~50% cost via the Batch API.

- Endpoint: `/batches`
- See: `06-recipes/06-batch-processing.md`

## 10. Domain-specialized models
Fine-tune a base model on your examples to lock in tone, format, or task behavior.

- Endpoints: `/files`, `/fine_tuning/jobs`

## Use-case → endpoint quick map

| Goal | Primary endpoint |
|------|------------------|
| Generate / chat | `/chat/completions`, `/responses` |
| Search / RAG | `/embeddings`, `/vector_stores` |
| Extract typed data | `/chat/completions` (json_schema) |
| Make images | `/images/generations` |
| Speak / listen | `/audio/speech`, `/audio/transcriptions` |
| Filter content | `/moderations` (free) |
| Bulk jobs | `/batches` |
| Custom model | `/fine_tuning/jobs` |
