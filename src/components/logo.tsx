import { BriefcaseBusinessIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, showText = true }: { className?: string; showText?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <BriefcaseBusinessIcon className="size-4.5" aria-hidden />
      </span>
      {showText ? (
        <span lang="en" dir="ltr" className="text-base">
          JobTrack
        </span>
      ) : null}
    </span>
  );
}
