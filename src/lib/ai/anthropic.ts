import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { logger } from "@/lib/logger";
import { AiOutputError, type AiProvider, type GenerateJsonRequest } from "./types";

/**
 * Anthropic Claude provider.
 * - Structured outputs (`output_config.format`) validated against the Zod schema.
 * - Server-side refusal fallback (`fallbacks: "default"`) so a safety decline on the
 *   main model is retried on a fallback model inside the same call.
 * - Prompt contents are never logged.
 */
export class AnthropicProvider implements AiProvider {
  readonly name = "anthropic";
  private client: Anthropic;

  constructor(apiKey: string, private model: string) {
    this.client = new Anthropic({ apiKey, maxRetries: 2, timeout: 90_000 });
  }

  async generateJson<S extends z.ZodType>(req: GenerateJsonRequest<S>): Promise<z.infer<S>> {
    const content: Anthropic.Beta.BetaContentBlockParam[] = [];
    for (const a of req.attachments ?? []) {
      if (a.kind === "image") {
        content.push({ type: "image", source: { type: "base64", media_type: a.mediaType, data: a.base64 } });
      } else {
        content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: a.base64 } });
      }
    }
    content.push({ type: "text", text: req.prompt });

    let response;
    try {
      response = await this.client.beta.messages.parse({
        model: this.model,
        max_tokens: req.maxTokens ?? 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: req.system,
        messages: [{ role: "user", content }],
        output_config: { effort: req.effort ?? "low", format: betaZodOutputFormat(req.schema) },
      });
    } catch (err) {
      if (err instanceof Anthropic.APIError) {
        logger.warn("ai.api_error", { status: err.status, type: err.name });
      } else {
        logger.error("ai.request_failed", err);
      }
      throw new AiOutputError("api");
    }

    if (response.stop_reason === "refusal") throw new AiOutputError("refusal");
    if (response.stop_reason === "max_tokens") throw new AiOutputError("truncated");
    if (response.parsed_output === null || response.parsed_output === undefined) throw new AiOutputError("invalid");
    // Re-validate: guarantees our own transforms/refinements ran.
    const checked = req.schema.safeParse(response.parsed_output);
    if (!checked.success) throw new AiOutputError("invalid");
    logger.info("ai.usage", {
      model: response.model,
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
    });
    return checked.data;
  }
}
