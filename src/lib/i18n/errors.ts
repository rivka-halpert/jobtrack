import { interpolate, type Dictionary } from "./config";

/** Translate a Zod message key (e.g. "tooLong:200") into the current language. */
export function translateFieldError(t: Dictionary, message: string): string {
  const [key, param] = message.split(":");
  const v = t.validation as Record<string, string>;
  const template = v[key];
  if (!template) return t.common.errorValidation;
  return interpolate(template, { max: param });
}

/** Translate an ActionResult error code. Feature-specific codes may be passed via `extra`. */
export function translateActionError(
  t: Dictionary,
  code: string,
  extra: Record<string, string> = {},
): string {
  if (extra[code]) return extra[code];
  switch (code) {
    case "unauthorized":
      return t.common.errorUnauthorized;
    case "validation":
      return t.common.errorValidation;
    case "not_found":
      return t.common.errorNotFound;
    case "conflict":
      return t.common.errorConflict;
    case "in_use":
      return t.common.errorInUse;
    case "rate_limited":
      return t.common.errorRateLimited;
    default:
      return t.common.errorGeneric;
  }
}
