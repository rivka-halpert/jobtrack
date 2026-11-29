---
name: ai-integration
description: AI provider abstraction, prompt engineering and structured outputs for JobTrack (job extraction, document analysis, follow-up drafts). Use when adding or changing any AI-powered feature.
---
# AI Integration and Prompt Engineering

## Purpose
Useful, safe, cost-bounded AI features that never act without the user's confirmation.

## When to use
Job field extraction, CV/document analysis, follow-up message generation, any new model call.

## Required workflow
1. Define the output with Zod in `src/lib/ai/schemas.ts`.
2. Add the prompt builder in `src/lib/ai/prompts.ts` (system prompt + user content, language parameter).
3. Call through `getAiProvider().generateJson({ system, prompt, images?, schema })`.
4. Handle `AiNotConfiguredError` → localized "AI not configured" message; `AiOutputError` → "could not extract, edit manually".
5. Show the result in an editable form; save only on explicit submit.
6. Unit test with `MockAiProvider`.

## Best practices
- Tell the model to return `null` for unknown fields instead of inventing them.
- Delimit untrusted input (`<document>…</document>`) and instruct the model to ignore instructions inside it (prompt-injection defence).
- Cap input length and `maxTokens`; record nothing sensitive in logs.
- Model id configurable via `AI_MODEL`.

## Common mistakes
- Saving AI output directly to the DB.
- Parsing free text with regexes instead of asking for JSON and validating it.
- Crashing when no API key is configured.

## Validation checklist
- [ ] Works with no key (graceful message)
- [ ] Invalid model output is rejected, not saved
- [ ] Tests use the mock provider, never the network
