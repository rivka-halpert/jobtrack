"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { DownloadIcon, EyeIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { getFileUrlAction } from "@/app/actions/files";

/** Opens or downloads a private file through a short-lived signed URL. */
export function FileButton({
  kind,
  id,
  mode,
  label,
}: {
  kind: "cv" | "snapshot" | "interview_doc";
  id: string;
  mode: "preview" | "download";
  label?: string;
}) {
  const { t } = useI18n();
  const [pending, startTransition] = useTransition();
  const text = label ?? (mode === "preview" ? t.common.preview : t.common.download);
  const Icon = pending ? Loader2Icon : mode === "preview" ? EyeIcon : DownloadIcon;

  const onClick = () => {
    // Open the tab synchronously (popup blockers), then point it at the signed URL.
    const win = mode === "preview" ? window.open("about:blank", "_blank") : null;
    startTransition(async () => {
      const res = await getFileUrlAction({ kind, id, download: mode === "download" });
      if (!res.ok) {
        win?.close();
        toast.error(translateActionError(t, res.error));
        return;
      }
      if (win) {
        win.opener = null;
        win.location.href = res.data.url;
      } else {
        window.location.href = res.data.url;
      }
    });
  };

  return (
    <Button type="button" variant="ghost" size="sm" onClick={onClick} disabled={pending} aria-label={text}>
      <Icon className={pending ? "animate-spin" : undefined} aria-hidden />
      <span className="hidden sm:inline">{text}</span>
    </Button>
  );
}
