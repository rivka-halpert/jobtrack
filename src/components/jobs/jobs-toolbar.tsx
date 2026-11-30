"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { KanbanSquareIcon, LayoutGridIcon, TableIcon } from "lucide-react";
import { NativeSelect } from "@/components/ui/native-select";
import { SearchInput } from "@/components/search-input";
import { useI18n } from "@/lib/i18n/client";
import { JOB_STATUSES } from "@/lib/domain/status";
import { JOB_SOURCES } from "@/lib/validation/entities";
import { cn } from "@/lib/utils";

const SORTS = ["updated_desc", "created_desc", "applied_desc", "applied_asc", "title_asc", "company_asc"] as const;
const VIEWS = [
  { id: "table", icon: TableIcon },
  { id: "cards", icon: LayoutGridIcon },
  { id: "kanban", icon: KanbanSquareIcon },
] as const;

export function JobsToolbar({ companies }: { companies: { id: string; name: string }[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, startTransition] = useTransition();
  const view = params.get("view") ?? "table";

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  return (
    <div className="mb-4 grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput className="min-w-0 flex-1 sm:max-w-xs" />
        <div role="radiogroup" aria-label={t.jobs.views.label} className="ms-auto inline-flex rounded-lg border p-0.5">
          {VIEWS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={view === id}
              onClick={() => set("view", id === "table" ? "" : id)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                view === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <Icon className="size-4" aria-hidden />
              <span className="hidden sm:inline">{t.jobs.views[id]}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <NativeSelect aria-label={t.jobs.filters.status} value={params.get("status") ?? ""} onChange={(e) => set("status", e.target.value)}>
          <option value="">{t.jobs.filters.allStatuses}</option>
          {JOB_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t.status[s]}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label={t.jobs.filters.source} value={params.get("source") ?? ""} onChange={(e) => set("source", e.target.value)}>
          <option value="">{t.jobs.filters.allSources}</option>
          {JOB_SOURCES.map((s) => (
            <option key={s} value={s}>
              {t.source[s]}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label={t.jobs.filters.company} value={params.get("company") ?? ""} onChange={(e) => set("company", e.target.value)}>
          <option value="">{t.jobs.filters.allCompanies}</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label={t.common.sort} value={params.get("sort") ?? "updated_desc"} onChange={(e) => set("sort", e.target.value === "updated_desc" ? "" : e.target.value)}>
          {SORTS.map((s) => (
            <option key={s} value={s}>
              {t.jobs.sortOptions[s]}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}
