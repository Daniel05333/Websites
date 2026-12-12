"use client";
import { useActionState } from "react";
import { loginAction } from "../actions";
import { Field, Input, buttonClass } from "@/components/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="space-y-4 rounded-xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
      <Field label="Email"><Input name="email" type="email" autoComplete="username" required autoFocus /></Field>
      <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className={buttonClass("primary") + " w-full"}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
