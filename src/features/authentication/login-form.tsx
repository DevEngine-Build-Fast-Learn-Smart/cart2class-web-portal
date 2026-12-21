"use client";
import { useActionState, useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, Mail, AlertCircle, Eye, EyeOff } from "lucide-react";
import { login, type AuthState } from "./actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { Role } from "@/types/domain";

const initialState: AuthState = {};

/* Colours come from --accent / --accent-hover / --accent-soft set by the page,
   with the portal brand blue as a fallback. */
const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 text-sm font-medium text-ink shadow-sm transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[color:var(--accent,#1D4ED8)] focus:ring-4 focus:ring-[color:var(--accent-soft,rgba(29,78,216,0.15))]";

export function LoginForm({
  expectedRole,
  buttonClassName,
  forgotPasswordHref = "/forgot-password",
}: {
  expectedRole?: Role;
  buttonClassName?: string;
  forgotPasswordHref?: string;
}) {
  const [state, action, pending] = useActionState(login, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const id = useId();

  return (
    <form action={action} className="space-y-4" noValidate>
      {expectedRole && <input type="hidden" name="expectedRole" value={expectedRole} />}

      <div>
        <label htmlFor={`${id}-email`} className="block text-[13px] font-semibold text-ink">
          Email address
        </label>
        <div className="relative mt-1.5">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            className={cn(inputClass, "pr-4")}
            placeholder="you@example.org"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor={`${id}-password`} className="block text-[13px] font-semibold text-ink">
            Password
          </label>
          <Link
            className="text-[13px] font-semibold text-[color:var(--accent-text,#1D4ED8)] hover:underline"
            href={forgotPasswordHref}
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative mt-1.5">
          <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id={`${id}-password`}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            className={cn(inputClass, "pr-11")}
            placeholder="••••••••"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span className="leading-snug">{state.error}</span>
        </div>
      )}

      <Button
        className={
          buttonClassName ||
          "!mt-6 h-11 w-full rounded-xl bg-[color:var(--accent,#1D4ED8)] text-[15px] font-semibold text-white shadow-sm hover:bg-[color:var(--accent-hover,#1E40AF)]"
        }
        type="submit"
        loading={pending}
        disabled={pending}
      >
        {pending ? (
          "Signing in…"
        ) : (
          <>
            Sign in
            <ArrowRight className="ml-2 h-4 w-4" />
          </>
        )}
      </Button>
    </form>
  );
}
