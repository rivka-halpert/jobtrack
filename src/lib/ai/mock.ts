import type { z } from "zod";
import type { AiProvider, GenerateJsonRequest } from "./types";

/**
 * Deterministic test double. Returns the queued response (validated against the
 * request schema), or a heuristic result derived from the prompt text.
 * Used by unit tests and E2E runs (`AI_PROVIDER=mock`), never in production.
 */
export class MockAiProvider implements AiProvider {
  readonly name = "mock";
  readonly calls: GenerateJsonRequest<z.ZodType>[] = [];
  private queue: unknown[] = [];

  enqueue(value: unknown) {
    this.queue.push(value);
    return this;
  }

  async generateJson<S extends z.ZodType>(req: GenerateJsonRequest<S>): Promise<z.infer<S>> {
    this.calls.push(req);
    const next = this.queue.length ? this.queue.shift() : heuristic(req.prompt);
    return req.schema.parse(next);
  }
}

function heuristic(prompt: string): unknown {
  const doc = prompt.match(/<document>([\s\S]*?)<\/document>/)?.[1]?.trim() ?? "";
  if (prompt.includes("FOLLOW_UP_MESSAGE")) {
    return { subject: "Follow-up", body: "Hello,\n\nI wanted to follow up on my application.\n\nThank you" };
  }
  const lines = doc.split("\n").map((l) => l.trim()).filter(Boolean);
  return {
    title: lines[0] ?? null,
    company: lines[1] ?? null,
    location: null,
    work_arrangement: null,
    description: lines.slice(2).join("\n") || null,
    requirements: null,
    salary_min: null,
    salary_max: null,
    salary_currency: null,
    category: null,
    published_at: null,
  };
}
