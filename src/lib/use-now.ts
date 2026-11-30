"use client";

import { useState } from "react";

/** Stable "now" for a client component's lifetime (keeps render pure). */
export function useNow(): number {
  const [now] = useState(() => Date.now());
  return now;
}
