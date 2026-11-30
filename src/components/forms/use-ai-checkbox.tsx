"use client";

import { useId } from "react";
import { SparklesIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

/**
 * Per-action "Use AI" choice. Sends `use_ai_field=1` so the server can tell an
 * unchecked box from a form that shows no checkbox at all.
 */
export function UseAiCheckbox({ available, defaultChecked }: { available: boolean; defaultChecked: boolean }) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <input type="hidden" name="use_ai_field" value="1" />
      <input
        id={id}
        type="checkbox"
        name="use_ai"
        defaultChecked={available && defaultChecked}
        disabled={!available}
        aria-describedby={`${id}-hint`}
        className="size-4 accent-primary disabled:opacity-50"
      />
      <label htmlFor={id} className="inline-flex items-center gap-1 font-medium">
        <SparklesIcon className="size-3.5 text-primary" aria-hidden />
        {t.ai.useAi}
      </label>
      <span id={`${id}-hint`} className="text-xs text-muted-foreground">
        {available ? `(${t.ai.useAiHint})` : t.ai.unavailable}
      </span>
    </div>
  );
}
