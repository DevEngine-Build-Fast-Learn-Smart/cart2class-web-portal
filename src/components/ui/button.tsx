"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { ButtonHTMLAttributes } from "react";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
  loadingText?: string;
};

export function Button({
  className,
  variant = "primary",
  loading,
  loadingText,
  disabled,
  type,
  children,
  ...props
}: ButtonProps) {
  const { pending } = useFormStatus();
  const isSubmit = type !== "button" && type !== "reset";
  const isLoading = loading !== undefined ? loading : isSubmit && pending;

  const variants = {
    primary: "bg-brand text-white hover:bg-blue-800",
    secondary: "border bg-white text-ink hover:bg-slate-50",
    ghost: "text-muted hover:bg-slate-100 hover:text-ink",
    danger: "bg-red-600 text-white hover:bg-red-700"
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        "inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-bold transition disabled:pointer-events-none disabled:opacity-60",
        variants[variant],
        className
      )}
      {...props}
    >
      {isLoading && <Loader2 className="mr-1.5 h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />}
      {isLoading && loadingText ? loadingText : children}
    </button>
  );
}

export function SubmitButton({
  className,
  loading,
  loadingText,
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  loadingText?: string;
}) {
  const { pending } = useFormStatus();
  const isLoading = loading !== undefined ? loading : pending;

  return (
    <button
      type="submit"
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 transition disabled:pointer-events-none disabled:opacity-60",
        className
      )}
      {...props}
    >
      {isLoading && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />}
      {isLoading && loadingText ? loadingText : children}
    </button>
  );
}
