"use client";

import { useActionForm } from "@/lib/use-action-form";
import { login } from "../actions";

export function LoginForm() {
  const [state, onSubmit, pending] = useActionForm(login, null);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8">
      <label className="block">
        <span className="text-sm text-muted">Username or email</span>
        <input name="email" type="text" autoComplete="username" placeholder="admin" required className="field" />
      </label>
      <label className="block">
        <span className="text-sm text-muted">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className="field" />
      </label>
      {state?.error && (
        <p className="text-sm text-[#c2553f]" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
