"use client";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/admin/actions";
import { buttonClass, cx, type ButtonVariant } from "./index";

type Action = (state: ActionState, fd: FormData) => Promise<ActionState>;

/** A form bound to a Server Action with inline success / error feedback. */
export function ActionForm({
  action, children, className, resetOnSuccess = false, confirm: confirmText, id,
}: { action: Action; children: React.ReactNode; className?: string; resetOnSuccess?: boolean; confirm?: string; id?: string }) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form id={id} ref={ref} action={formAction} className={className}
      onSubmit={(e) => { if (confirmText && !window.confirm(confirmText)) e.preventDefault(); }}>
      {children}
      {state?.error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">{state.error}</p>}
      {state?.ok && state.message && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">{state.message}</p>}
    </form>
  );
}

export function SubmitButton({ children, variant = "primary", size = "md", className, name, value }: { children: React.ReactNode; variant?: ButtonVariant; size?: "sm" | "md"; className?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={cx(buttonClass(variant, size), className)}>
      {pending && <svg className="size-3.5 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".25" strokeWidth="4" /><path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" /></svg>}
      {children}
    </button>
  );
}

/** Plain server-action form (no state) with an optional confirm dialog. */
export function ConfirmForm({ action, confirm: confirmText, children, className }: { action: (fd: FormData) => Promise<void>; confirm?: string; children: React.ReactNode; className?: string }) {
  return (
    <form action={action} className={className} onSubmit={(e) => { if (confirmText && !window.confirm(confirmText)) e.preventDefault(); }}>
      {children}
    </form>
  );
}
