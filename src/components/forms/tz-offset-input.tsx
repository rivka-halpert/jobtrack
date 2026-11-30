"use client";

import { useEffect, useRef } from "react";

/** Sends the browser's timezone offset so the server can interpret datetime-local values. */
export function TzOffsetInput() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.value = String(new Date().getTimezoneOffset());
  }, []);
  return <input ref={ref} type="hidden" name="tz_offset" defaultValue="" />;
}
