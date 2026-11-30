"use client";

import { ActionForm } from "@/components/forms/action-form";
import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CopyIcon, MailIcon, MessageSquareTextIcon, SparklesIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { UseAiCheckbox } from "@/components/forms/use-ai-checkbox";
import type { AiAvailability } from "@/components/jobs/import-panel";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { generateFollowUpAction } from "@/app/(app)/followups/actions";
import { cn } from "@/lib/utils";

/**
 * Drafts a follow-up message for the user to edit, copy and send THEMSELVES.
 * There is deliberately no "send" capability anywhere in the app.
 */
export function MessageComposer({
  jobId,
  contacts,
  ai,
  onApproved,
}: {
  jobId: string;
  ai: AiAvailability;
  contacts: { id: string; full_name: string; email: string | null }[];
  onApproved?: () => void;
}) {
  const { t, locale } = useI18n();
  const m = t.message;
  const [open, setOpen] = useState(false);
  const [state, action, isPending] = useActionState(generateFollowUpAction, null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const handled = useRef<unknown>(null);

  useEffect(() => {
    if (!state || handled.current === state || !state.ok) return;
    handled.current = state;
    setSubject(state.data.subject);
    setBody(state.data.body);
    setEmail(state.data.email);
  }, [state]);

  const approve = async () => {
    const text = subject ? `${subject}\n\n${body}` : body;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(m.approvedToast);
      onApproved?.();
    } catch {
      toast.error(t.common.errorGeneric);
    }
  };

  const mailto = email
    ? `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline">
            <MessageSquareTextIcon aria-hidden />
            {t.followups.generateMessage}
          </Button>
        }
      />
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{m.title}</DialogTitle>
          <DialogDescription>{m.subtitle}</DialogDescription>
        </DialogHeader>
        <ActionForm action={action} pending={isPending} className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="job_id" value={jobId} />
          <div className="grid gap-1.5">
            <Label htmlFor="msg-lang">{m.language}</Label>
            <NativeSelect id="msg-lang" name="language" defaultValue={locale}>
              <option value="he">{t.common.hebrew}</option>
              <option value="en">{t.common.english}</option>
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="msg-tone">{m.tone}</Label>
            <NativeSelect id="msg-tone" name="tone" defaultValue="formal">
              <option value="formal">{m.toneFormal}</option>
              <option value="friendly">{m.toneFriendly}</option>
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="msg-channel">{m.channel}</Label>
            <NativeSelect id="msg-channel" name="channel" defaultValue="email">
              <option value="email">{m.channelEmail}</option>
              <option value="linkedin">{m.channelLinkedin}</option>
              <option value="whatsapp">{m.channelWhatsapp}</option>
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="msg-contact">{m.recipient}</Label>
            <NativeSelect id="msg-contact" name="contact_id" defaultValue={contacts[0]?.id ?? ""}>
              <option value="">{t.common.none}</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="sm:col-span-2">
            <UseAiCheckbox available={ai.available} defaultChecked={ai.defaultOn} />
          </div>
          <FormAlert className="sm:col-span-2" message={state && !state.ok ? translateActionError(t, state.error) : null} />
          <SubmitButton variant="secondary" pendingLabel={m.generating} className="sm:col-span-2 sm:justify-self-start">
            <SparklesIcon aria-hidden />
            {body ? m.regenerate : m.generate}
          </SubmitButton>
        </ActionForm>

        {body ? (
          <div className="grid gap-3 border-t pt-4">
            {state?.ok ? (
              <p className="text-xs text-muted-foreground">{state.data.source === "ai" ? m.aiGenerated : m.template}</p>
            ) : null}
            <div className="grid gap-1.5">
              <Label htmlFor="msg-subject">{m.subject}</Label>
              <Input id="msg-subject" value={subject} onChange={(e) => setSubject(e.target.value)} dir="auto" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="msg-body">{m.body}</Label>
              <Textarea id="msg-body" value={body} onChange={(e) => setBody(e.target.value)} rows={10} dir="auto" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={approve}>
                <CopyIcon aria-hidden />
                {m.approve}
              </Button>
              {mailto ? (
                <a href={mailto} className={cn(buttonVariants({ variant: "outline" }))}>
                  <MailIcon aria-hidden />
                  {m.openMail}
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
