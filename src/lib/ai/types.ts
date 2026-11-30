import type { z } from "zod";

export class AiNotConfiguredError extends Error {
  constructor() {
    super("ai_not_configured");
    this.name = "AiNotConfiguredError";
  }
}

/** The model answered but the output was unusable (refusal, truncation, schema mismatch). */
export class AiOutputError extends Error {
  constructor(public reason: "refusal" | "truncated" | "invalid" | "api") {
    super(`ai_output_${reason}`);
    this.name = "AiOutputError";
  }
}

export type AiAttachment =
  | { kind: "image"; mediaType: "image/png" | "image/jpeg"; base64: string }
  | { kind: "pdf"; base64: string };

export interface GenerateJsonRequest<S extends z.ZodType> {
  system: string;
  prompt: string;
  attachments?: AiAttachment[];
  schema: S;
  maxTokens?: number;
  effort?: "low" | "medium" | "high";
}

/** Provider abstraction: swap Anthropic for another vendor or a test double. */
export interface AiProvider {
  readonly name: string;
  generateJson<S extends z.ZodType>(req: GenerateJsonRequest<S>): Promise<z.infer<S>>;
}
