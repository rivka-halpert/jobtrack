import "server-only";
import { UnauthorizedError } from "@/lib/auth";
import { fail } from "@/lib/actions";
import { logger } from "@/lib/logger";

interface PgLikeError {
  code?: string;
  message?: string;
}

/** Maps Postgres / PostgREST error codes to safe ActionResult codes. */
export function pgErrorCode(err: PgLikeError | null | undefined): string {
  switch (err?.code) {
    case "23505":
      return "conflict";
    case "23503":
      return "in_use";
    case "PGRST116":
    case "P0002":
      return "not_found";
    case "42501":
      return "not_found"; // RLS denial → don't reveal existence
    case "23514":
    case "22001":
    case "22P02":
      return "validation";
    default:
      return "unknown";
  }
}

/** Convert anything thrown inside an action into a safe failure result. */
export function handleActionError(event: string, err: unknown) {
  if (err instanceof UnauthorizedError) return fail("unauthorized");
  const code = pgErrorCode(err as PgLikeError);
  if (code === "unknown") logger.error(event, err);
  return fail(code);
}

export class ActionFailure extends Error {
  constructor(public code: string) {
    super(code);
  }
}

/** Throw on a Supabase error, so the action's catch block can map it. */
export function check<R extends { data: unknown; error: PgLikeError | null }>(result: R): NonNullable<R["data"]> {
  if (result.error) throw result.error;
  if (result.data === null || result.data === undefined) throw { code: "PGRST116", message: "no rows" } satisfies PgLikeError;
  return result.data as NonNullable<R["data"]>;
}
