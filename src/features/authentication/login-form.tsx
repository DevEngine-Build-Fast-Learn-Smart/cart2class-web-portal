"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, Mail, AlertCircle, Eye, EyeOff } from "lucide-react";
import { login, type AuthState } from "./actions";
import { Button } from "@/components/ui/button";
import type { Role } from "@/types/domain";

const initialState: AuthState = {};

export function LoginForm({
  expectedRole,
  buttonClassName,
  forgotPasswordHref = "/forgot-password"
}: {
  expectedRole?: Role;
  buttonClassName?: string;
  forgotPasswordHref?: string;
}) {
  const [state, action, pending] = useActionState(login, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="space-y-4" noValidate>
      {expectedRole && <input type="hidden" name="expectedRole" value={expectedRole} />}
      
      <label className="block text-xs font-bold text-ink">
        Email address
        <div className="relative mt-1.5">
          <Mail className="absolute left-3.5 top-3 h-4 w-4 text-muted" />
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm font-medium text-ink placeholder:text-slate-400 focus:border-brand focus:ring-2 focus:ring-brand/20 transition"
            placeholder="you@example.org"
          />
        </div>
      </label>

      <label className="block text-xs font-bold text-ink">
        Password
        <div className="relative mt-1.5">
          <LockKeyhole className="absolute left-3.5 top-3 h-4 w-4 text-muted" />
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm font-medium text-ink placeholder:text-slate-400 focus:border-brand focus:ring-2 focus:ring-brand/20 transition"
            placeholder="••••••••"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2 top-1.5 grid h-7 w-7 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </label>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/90 p-3 text-xs font-semibold text-rose-800 animate-in fade-in duration-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
          <span className="leading-snug">{state.error}</span>
        </div>
      )}

      <div className="flex items-center justify-between text-xs">
        <span className="text-muted">Secure access for authorized users</span>
        <Link className="font-bold text-brand hover:underline" href={forgotPasswordHref}>
          Forgot password?
        </Link>
      </div>

      <Button
        className={buttonClassName || "w-full h-10 text-sm font-bold shadow-sm"}
        type="submit"
        loading={pending}
        disabled={pending}
      >
        {pending ? "Signing in…" : (
          <>
            Sign in
            <ArrowRight className="ml-2 h-4 w-4" />
          </>
        )}
      </Button>
    </form>
  );
}
