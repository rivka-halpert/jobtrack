import "server-only";
import { cache } from "react";

/** One timestamp per server request, so every component of a page agrees on "now". */
export const requestTime = cache(() => Date.now());
