"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";
import { interpolate } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function Pagination({ page, pageCount }: { page: number; pageCount: number }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const params = useSearchParams();
  if (pageCount <= 1) return null;

  const href = (p: number) => {
    const next = new URLSearchParams(params.toString());
    if (p <= 1) next.delete("page");
    else next.set("page", String(p));
    return `${pathname}?${next.toString()}`;
  };
  const linkClass = (disabled: boolean) =>
    cn(buttonVariants({ variant: "outline", size: "lg" }), disabled && "pointer-events-none opacity-50");

  return (
    <nav aria-label={t.common.page.replace(/\{.*?\}/g, "").trim()} className="mt-4 flex items-center justify-between gap-2">
      <Link href={href(page - 1)} className={linkClass(page <= 1)} aria-disabled={page <= 1} tabIndex={page <= 1 ? -1 : undefined}>
        {/* "Previous" points toward the reading start: right in RTL, left in LTR */}
        <ChevronRightIcon className="ltr:rotate-180" aria-hidden />
        {t.common.previous}
      </Link>
      <span className="text-sm text-muted-foreground tabular-nums">
        {interpolate(t.common.page, { page, total: pageCount })}
      </span>
      <Link href={href(page + 1)} className={linkClass(page >= pageCount)} aria-disabled={page >= pageCount} tabIndex={page >= pageCount ? -1 : undefined}>
        {t.common.next}
        <ChevronLeftIcon className="ltr:rotate-180" aria-hidden />
      </Link>
    </nav>
  );
}
