"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { FileTextIcon, PencilIcon, StarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDelete } from "@/components/confirm-delete";
import { FileButton } from "@/components/file-button";
import { useI18n } from "@/lib/i18n/client";
import { interpolate } from "@/lib/i18n/config";
import { translateActionError } from "@/lib/i18n/errors";
import { formatBytes, formatDate } from "@/lib/i18n/format";
import { deleteCvAction, setDefaultCvAction } from "@/app/(app)/cvs/actions";
import { CvDialog } from "./cv-dialog";
import type { CvRow } from "@/lib/data/cvs";

export function CvCard({ cv }: { cv: CvRow }) {
  const { t, locale } = useI18n();
  const [pending, start] = useTransition();
  const isPdf = cv.mime_type === "application/pdf";

  return (
    <Card className="h-full gap-3 p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
          <FileTextIcon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold" dir="auto">
              {cv.name}
            </p>
            {cv.is_default ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 text-xs font-medium text-primary-foreground">
                <StarIcon className="size-3" aria-hidden />
                {t.cvs.default}
              </span>
            ) : null}
            <span className="rounded-full border px-2 text-xs">{t.cvLanguage[cv.language]}</span>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            <bdi>{cv.file_name}</bdi> · {formatBytes(cv.size_bytes, locale)} · {formatDate(cv.created_at, locale)}
          </p>
        </div>
      </div>
      {cv.description ? <p className="text-sm text-muted-foreground" dir="auto">{cv.description}</p> : null}
      <div className="flex flex-wrap gap-1.5">
        {cv.category ? <span className="rounded-md bg-muted px-2 py-0.5 text-xs">{cv.category}</span> : null}
        {cv.tags.map((tag) => (
          <span key={tag} className="rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground" dir="auto">
            #{tag}
          </span>
        ))}
      </div>
      {cv.usedIn > 0 ? <p className="text-xs text-muted-foreground">{interpolate(t.cvs.usedIn, { count: cv.usedIn })}</p> : null}
      <div className="mt-auto flex flex-wrap items-center gap-1 border-t pt-2">
        {isPdf ? <FileButton kind="cv" id={cv.id} mode="preview" /> : null}
        <FileButton kind="cv" id={cv.id} mode="download" />
        <CvDialog
          cv={cv}
          trigger={
            <Button variant="ghost" size="sm">
              <PencilIcon aria-hidden />
              <span className="hidden sm:inline">{t.common.edit}</span>
            </Button>
          }
        />
        {!cv.is_default ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await setDefaultCvAction(cv.id);
                if (!r.ok) toast.error(translateActionError(t, r.error));
              })
            }
          >
            <StarIcon aria-hidden />
            <span className="hidden sm:inline">{t.cvs.setDefault}</span>
          </Button>
        ) : null}
        <div className="ms-auto">
          <ConfirmDelete action={deleteCvAction.bind(null, cv.id)} title={t.cvs.deleteTitle} description={t.cvs.deleteBody} size="icon-sm" />
        </div>
      </div>
    </Card>
  );
}
