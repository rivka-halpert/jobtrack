import { z } from "zod";

/** Error codes are translated on the client via `dictionary.common` / feature sections. */
export type ActionErrorCode =
  | "unauthorized"
  | "validation"
  | "not_found"
  | "conflict"
  | "in_use"
  | "rate_limited"
  | "unknown"
  | (string & {});

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: ActionErrorCode;
      /** field name -> list of message keys (from dictionary.validation) */
      fieldErrors?: Record<string, string[]>;
      /** Extra machine-readable context (e.g. duplicate matches). Never secrets. */
      details?: unknown;
    };

export function ok(): ActionResult<undefined>;
export function ok<T>(data: T): ActionResult<T>;
export function ok<T>(data?: T): ActionResult<T | undefined> {
  return { ok: true, data };
}

export function fail(error: ActionErrorCode, fieldErrors?: Record<string, string[]>, details?: unknown) {
  return { ok: false as const, error, fieldErrors, details };
}

export function validationFail(err: z.ZodError) {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fail("validation", fieldErrors);
}

/** Initial state for useActionState. */
export const idle = { ok: true as const, data: undefined, idle: true as const };
export type FormState<T = undefined> = ActionResult<T> | typeof idle;
