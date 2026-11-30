import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatTile({
  label,
  value,
  icon: Icon,
  href,
  className,
}: {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  href?: string;
  className?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        {Icon ? <Icon className="size-4 text-muted-foreground" aria-hidden /> : null}
      </div>
      <p data-stat-value className="text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
    </>
  );
  const cls = cn("grid gap-2 rounded-xl border bg-card p-4 transition-shadow", href && "hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className);
  return href ? (
    <Link href={href} className={cls} data-stat={label}>
      {body}
    </Link>
  ) : (
    <div className={cls} data-stat={label}>
      {body}
    </div>
  );
}
