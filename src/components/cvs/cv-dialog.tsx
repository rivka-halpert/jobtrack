"use client";

import type { ReactElement } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/forms/field";
import { FormDialog } from "@/components/forms/form-dialog";
import { useI18n } from "@/lib/i18n/client";
import { updateCvAction, uploadCvAction } from "@/app/(app)/cvs/actions";

export interface CvValues {
  id: string;
  name: string;
  language: "he" | "en";
  category: string | null;
  tags: string[];
  description: string | null;
  is_default: boolean;
}

export function CvDialog({ cv, trigger }: { cv?: CvValues; trigger: ReactElement }) {
  const { t, locale } = useI18n();
  const f = t.cvs.fields;
  return (
    <FormDialog
      title={cv ? t.cvs.editTitle : t.cvs.uploadTitle}
      trigger={trigger}
      action={cv ? updateCvAction : uploadCvAction}
      successMessage={cv ? t.common.savedToast : t.cvs.uploaded}
    >
      {(errors) => (
        <>
          {cv ? <input type="hidden" name="id" value={cv.id} /> : null}
          {!cv ? (
            <Field label={f.file} name="file" errors={errors} required>
              {(p) => <Input {...p} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />}
            </Field>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={f.name} name="name" errors={errors} required>
              {(p) => <Input {...p} defaultValue={cv?.name} dir="auto" />}
            </Field>
            <Field label={f.language} name="language" errors={errors} required>
              {(p) => (
                <NativeSelect {...p} defaultValue={cv?.language ?? locale}>
                  <option value="he">{t.cvLanguage.he}</option>
                  <option value="en">{t.cvLanguage.en}</option>
                </NativeSelect>
              )}
            </Field>
            <Field label={f.category} name="category" errors={errors}>
              {(p) => <Input {...p} defaultValue={cv?.category ?? ""} dir="auto" />}
            </Field>
            <Field label={f.tags} name="tags" errors={errors} hint={f.tagsHint}>
              {(p) => <Input {...p} defaultValue={cv?.tags.join(", ") ?? ""} dir="auto" />}
            </Field>
          </div>
          <Field label={f.description} name="description" errors={errors}>
            {(p) => <Textarea {...p} rows={3} defaultValue={cv?.description ?? ""} dir="auto" />}
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_default" defaultChecked={cv?.is_default} className="size-4 accent-primary" />
            {f.isDefault}
          </label>
        </>
      )}
    </FormDialog>
  );
}
