import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Isolates left-to-right content (emails, URLs, phone numbers, code) inside
 * Hebrew text so punctuation and digits don't get reordered by the bidi algorithm.
 */
export function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={cn("inline-block", className)}>
      {children}
    </bdi>
  );
}
