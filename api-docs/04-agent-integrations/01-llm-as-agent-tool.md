---
title: LLM as an Agent Tool
description: Use the OpenAI API as a reasoning/generation tool inside an autonomous agent.
---

# LLM as an Agent Tool

In an agent architecture, the OpenAI model is the "brain" that plans, decides which tools to call, interprets results, and produces final answers. This page frames how to wire the API into an agent loop.

## The agent loop

```mermaid
flowchart TD
    A[User goal] --> B[LLM: plan / pick tool]
    B -->|tool call| C[Execute tool]
    C -->|result| B
    B -->|no tool needed| D[Final answer]
```

1. Send the goal + available tools to the model.
2. If the model returns a tool call, execute it and feed the result back.
3. Repeat until the model answers without a tool call.
4. Guard with iteration limits and timeouts.

## Minimal agent (Chat Completions)

```python
import json, os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

def search_docs(query): return f"(stub) results for {query}"
def calculator(expr): return str(eval(expr, {"__builtins__": {}}))

TOOLS = {
    "search_docs": search_docs,
    "calculator": calculator,
}
tool_specs = [
    {"type": "function", "function": {
        "name": "search_docs", "description": "Search internal docs",
        "parameters": {"type": "object",
                       "properties": {"query": {"type": "string"}},
                       "required": ["query"], "additionalProperties": False}}},
    {"type": "function", "function": {
        "name": "calculator", "description": "Evaluate a math expression",
        "parameters": {"type": "object",
                       "properties": {"expr": {"type": "string"}},
                       "required": ["expr"], "additionalProperties": False}}},
]

def run_agent(goal, max_steps=6):
    messages = [
        {"role": "system", "content": "You are an agent. Use tools when helpful."},
        {"role": "user", "content": goal},
    ]
    for _ in range(max_steps):
        r = client.chat.completions.create(
            model="gpt-4o-mini", messages=messages,
            tools=tool_specs, max_tokens=400)
        msg = r.choices[0].message
        messages.append(msg)
        if not msg.tool_calls:
            return msg.content
        for call in msg.tool_calls:
            args = json.loads(call.function.arguments)
            result = TOOLS[call.function.name](**args)
            messages.append({"role": "tool", "tool_call_id": call.id,
                             "content": str(result)})
    return "Stopped: max steps reached."

print(run_agent("What is 144 * 12, and search docs for 'refund policy'?"))
```

## Responses API agents (built-in tools)

The Responses API ships built-in tools — `web_search`, `file_search`, `code_interpreter` — so the model can act without you implementing those tools:

```python
r = client.responses.create(
    model="gpt-4o-mini",
    input="Find today's weather in Boston and summarize.",
    tools=[{"type": "web_search"}],
    max_output_tokens=300,
)
print(r.output_text)
```

## Practical guardrails

| Risk | Mitigation |
|------|------------|
| Infinite tool loops | `max_steps` cap |
| Runaway cost | `max_tokens`, cheap model, log `usage` |
| Unsafe tool args | Validate/whitelist before executing |
| Prompt injection | Moderate inputs; sandbox tool execution |
| Slow tools | Timeouts on each tool |

## Higher-level frameworks

The OpenAI **Agents SDK**, plus LangChain, LlamaIndex, and others, wrap this loop. They still call `/chat/completions` or `/responses` under the hood — the principles here apply.

See `04-mcp-server-integration.md` to expose OpenAI as MCP tools, and `02-function-tool-calling.md` for the full calling protocol.
