"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

const PRESETS = ["30d", "90d", "1y", "all"] as const;

/** Date-range filter: presets or explicit from/to (application date). One row above the charts. */
export function RangeFilter({ preset, from, to }: { preset: string; from: string | null; to: string | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();

  const go = (params: Record<string, string | null>) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    start(() => router.replace(`${pathname}?${sp.toString()}`, { scroll: false }));
  };

  return (
    <div className="mb-5 flex flex-wrap items-end gap-3" aria-busy={pending || undefined}>
      <div role="radiogroup" aria-label={t.analytics.range} className="inline-flex rounded-lg border p-0.5">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={preset === p}
            onClick={() => go({ range: p === "all" ? null : p })}
            className={cn(
              "h-8 rounded-md px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              preset === p ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
            )}
          >
            {t.analytics.presets[p]}
          </button>
        ))}
      </div>
      <div className="grid gap-1">
        <Label htmlFor="range-from" className="text-xs">
          {t.analytics.from}
        </Label>
        <Input id="range-from" type="date" defaultValue={from ?? ""} className="h-9 w-40" onChange={(e) => go({ from: e.target.value || null, to })} />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="range-to" className="text-xs">
          {t.analytics.to}
        </Label>
        <Input id="range-to" type="date" defaultValue={to ?? ""} className="h-9 w-40" onChange={(e) => go({ from, to: e.target.value || null })} />
      </div>
    </div>
  );
}
