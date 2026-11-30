"use client";

import { useState } from "react";
import { FileUpIcon, LinkIcon, PencilLineIcon } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/lib/i18n/client";
import { JobForm, type JobFormValues } from "./job-form";
import { ImportPanel, type AiAvailability, type ExtractionOutcome } from "./import-panel";

type Props = Omit<React.ComponentProps<typeof JobForm>, "initial" | "banner"> & { defaultCompanyId?: string; ai: AiAvailability };

/**
 * Three ways to add a job. URL/file extraction never saves anything:
 * it pre-fills the same editable form, which the user reviews and submits.
 */
export function NewJobTabs({ defaultCompanyId, ai, ...formProps }: Props) {
  const { t } = useI18n();
  const [tab, setTab] = useState("manual");
  const [extracted, setExtracted] = useState<ExtractionOutcome | null>(null);
  const [formKey, setFormKey] = useState(0);

  const onExtracted = (outcome: ExtractionOutcome) => {
    setExtracted(outcome);
    setFormKey((k) => k + 1);
  };

  const initial: JobFormValues = extracted
    ? matchCompany(extracted.fields, formProps.companies)
    : { company_id: defaultCompanyId ?? null };

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="gap-4">
      <TabsList className="w-full sm:w-auto">
        <TabsTrigger value="manual">
          <PencilLineIcon aria-hidden />
          {t.importJob.methodManual}
        </TabsTrigger>
        <TabsTrigger value="url">
          <LinkIcon aria-hidden />
          {t.importJob.methodUrl}
        </TabsTrigger>
        <TabsTrigger value="file">
          <FileUpIcon aria-hidden />
          {t.importJob.methodFile}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="manual">
        <JobForm key={`m-${formKey}`} {...formProps} initial={initial} />
      </TabsContent>
      {(["url", "file"] as const).map((mode) => (
        <TabsContent key={mode} value={mode} className="grid gap-6">
          <ImportPanel mode={mode} ai={ai} onExtracted={onExtracted} />
          {extracted && extracted.mode === mode ? (
            <JobForm
              key={`${mode}-${formKey}`}
              {...formProps}
              initial={initial}
              banner={
                <div role="status" className="rounded-xl border border-primary/30 bg-accent p-4 text-sm">
                  <p className="font-semibold">{t.importJob.reviewTitle}</p>
                  <p className="text-muted-foreground">{t.importJob.reviewBody}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {extracted.method === "ai" ? t.importJob.aiUsed : extracted.method === "page" ? t.importJob.structuredUsed : t.importJob.textUsed}
                    {extracted.partial ? ` · ${t.importJob.partial}` : ""}
                  </p>
                </div>
              }
            />
          ) : null}
        </TabsContent>
      ))}
    </Tabs>
  );
}

function matchCompany(fields: JobFormValues, companies: { id: string; name: string }[]): JobFormValues {
  const name = fields.new_company_name?.trim().toLowerCase();
  const match = name ? companies.find((c) => c.name.trim().toLowerCase() === name) : undefined;
  return match ? { ...fields, company_id: match.id, new_company_name: null } : fields;
}
