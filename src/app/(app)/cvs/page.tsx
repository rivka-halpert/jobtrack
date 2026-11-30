import type { Metadata } from "next";
import { FileTextIcon, UploadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { CvDialog } from "@/components/cvs/cv-dialog";
import { CvCard } from "@/components/cvs/cv-card";
import { getI18n } from "@/lib/i18n/server";
import { listCvs } from "@/lib/data/cvs";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.cvs.title };
}

export default async function CvsPage() {
  const { t } = await getI18n();
  const cvs = await listCvs();
  const upload = (
    <CvDialog
      trigger={
        <Button size="lg">
          <UploadIcon aria-hidden />
          {t.cvs.upload}
        </Button>
      }
    />
  );
  return (
    <>
      <PageHeader title={t.cvs.title} description={t.cvs.subtitle} actions={upload} />
      {cvs.length === 0 ? (
        <EmptyState icon={FileTextIcon} title={t.cvs.empty} description={t.cvs.emptyBody} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {cvs.map((cv) => (
            <li key={cv.id}>
              <CvCard cv={cv} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
