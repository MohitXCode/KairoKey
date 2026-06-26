"use client";

import { useActionState } from "react";
import { sendPasswordResetAction, type AuthState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Mail, CheckCircle } from "lucide-react";

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    sendPasswordResetAction,
    {}
  );

  if (state.success) {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <div className="flex items-center justify-center w-12 h-12 rounded-full border border-border bg-accent">
          <CheckCircle size={20} className="text-emerald-500" />
        </div>
        <div>
          <p className="font-medium text-foreground mb-1">Check your inbox</p>
          <p className="text-sm text-muted-foreground">
            If <span className="text-foreground font-mono">{state.email}</span> has an account,
            we sent a password reset link. Check your spam folder if you don&apos;t see it.
          </p>
        </div>
        <a
          href="/login"
          className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors"
        >
          Back to sign in
        </a>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.error && (
        <div className="callout callout-error text-sm" role="alert" aria-live="polite">
          {state.error}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="forgot-email" className="text-sm font-medium">
          Email address
        </label>
        <Input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          autoFocus
          className={cn(state.fieldErrors?.email && "border-destructive")}
        />
        {state.fieldErrors?.email && (
          <p className="text-xs text-destructive" role="alert">
            {state.fieldErrors.email[0]}
          </p>
        )}
      </div>

      <Button
        id="forgot-send"
        type="submit"
        className="w-full mt-1 gap-2"
        loading={isPending}
        disabled={isPending}
      >
        <Mail size={14} />
        Send Reset Link
      </Button>
    </form>
  );
}