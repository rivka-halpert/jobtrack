"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { FileTextIcon, LockIcon, PaperclipIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { EmptyState } from "@/components/empty-state";
import { FileButton } from "@/components/file-button";
import { useI18n } from "@/lib/i18n/client";
import { interpolate } from "@/lib/i18n/config";
import { translateActionError } from "@/lib/i18n/errors";
import { formatBytes, formatDateTime } from "@/lib/i18n/format";
import { attachCvAction } from "@/app/(app)/jobs/actions";

interface Snapshot {
  id: string;
  cv_version_id: string | null;
  version_name: string;
  language: "he" | "en";
  file_name: string;
  size_bytes: number;
  created_at: string;
}

export function JobCvSection({
  jobId,
  snapshots,
  cvs,
}: {
  jobId: string;
  snapshots: Snapshot[];
  cvs: { id: string; name: string; language: string; is_default: boolean }[];
}) {
  const { t, locale } = useI18n();
  const s = t.jobs.cvSection;
  const [selected, setSelected] = useState(cvs.find((c) => c.is_default)?.id ?? cvs[0]?.id ?? "");
  const [pending, startTransition] = useTransition();

  const attach = () =>
    startTransition(async () => {
      const res = await attachCvAction(jobId, selected);
      if (res.ok) toast.success(s.attached);
      else toast.error(translateActionError(t, res.error));
    });

  return (
    <div className="grid gap-4">
      <div className="grid gap-2 rounded-xl border bg-muted/30 p-4">
        <p className="text-sm font-medium">{s.attach}</p>
        <p className="text-xs text-muted-foreground">{s.attachHint}</p>
        {cvs.length === 0 ? (
          <p className="text-sm">
            {s.noCvs}{" "}
            <Link href="/cvs" className="text-primary hover:underline">
              {t.nav.cvs}
            </Link>
          </p>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <NativeSelect aria-label={s.select} value={selected} onChange={(e) => setSelected(e.target.value)} className="sm:w-72">
              {cvs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({t.cvLanguage[c.language as "he" | "en"]})
                </option>
              ))}
            </NativeSelect>
            <Button onClick={attach} disabled={!selected || pending}>
              <PaperclipIcon aria-hidden />
              {s.attach}
            </Button>
          </div>
        )}
      </div>

      {snapshots.length === 0 ? (
        <EmptyState compact icon={FileTextIcon} title={s.none} />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {snapshots.map((snap) => (
            <li key={snap.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <LockIcon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{interpolate(s.snapshotOf, { name: snap.version_name })}</p>
                  <p className="text-xs text-muted-foreground">
                    <bdi>{snap.file_name}</bdi> · {formatBytes(snap.size_bytes, locale)} · {t.cvLanguage[snap.language]} ·{" "}
                    {formatDateTime(snap.created_at, locale)}
                  </p>
                  {snap.cv_version_id === null ? <p className="text-xs text-amber-700 dark:text-amber-300">{s.sourceDeleted}</p> : null}
                </div>
              </div>
              <div className="flex">
                {snap.file_name.toLowerCase().endsWith(".pdf") ? <FileButton kind="snapshot" id={snap.id} mode="preview" /> : null}
                <FileButton kind="snapshot" id={snap.id} mode="download" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
