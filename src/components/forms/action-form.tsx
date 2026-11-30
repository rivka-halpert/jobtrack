"use client";

import { createContext, startTransition, use, type ComponentProps, type FormEvent } from "react";

const PendingContext = createContext<boolean | null>(null);

/** Pending state of the nearest ActionForm (null when not inside one). */
export function useActionFormPending() {
  return use(PendingContext);
}

interface ActionFormProps extends Omit<ComponentProps<"form">, "action" | "onSubmit"> {
  /** The dispatch function returned by useActionState. */
  action: (formData: FormData) => void;
  pending: boolean;
}

/**
 * A <form> for server actions that does NOT reset the user's input.
 * React 19 automatically resets uncontrolled fields after `<form action>` submissions,
 * which wipes the form when validation fails. Dispatching from onSubmit avoids that.
 */
export function ActionForm({ action, pending, children, ...props }: ActionFormProps) {
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const formData = new FormData(e.currentTarget, submitter);
    startTransition(() => action(formData));
  };
  return (
    <PendingContext value={pending}>
      <form {...props} onSubmit={onSubmit} aria-busy={pending || undefined}>
        {children}
      </form>
    </PendingContext>
  );
}
