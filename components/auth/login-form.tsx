"use client";

import { useActionState } from "react";
import { loginAction, type AuthState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const initialState: AuthState = {};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState
  );

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {/* Global error */}
      {state.error && (
        <div
          className="callout callout-error text-sm"
          role="alert"
          aria-live="polite"
        >
          {state.error}
        </div>
      )}

      {/* Email */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-email" className="text-sm font-medium">
          Email
        </label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          aria-describedby={
            state.fieldErrors?.email ? "login-email-error" : undefined
          }
          className={cn(state.fieldErrors?.email && "border-destructive")}
        />
        {state.fieldErrors?.email && (
          <p
            id="login-email-error"
            className="text-xs text-destructive"
            role="alert"
          >
            {state.fieldErrors.email[0]}
          </p>
        )}
      </div>

      {/* Password */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="login-password" className="text-sm font-medium">
            Password
          </label>
          <a
            href="/forgot-password"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Forgot password?
          </a>
        </div>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••••"
          required
          aria-describedby={
            state.fieldErrors?.password ? "login-password-error" : undefined
          }
          className={cn(state.fieldErrors?.password && "border-destructive")}
        />
        {state.fieldErrors?.password && (
          <p
            id="login-password-error"
            className="text-xs text-destructive"
            role="alert"
          >
            {state.fieldErrors.password[0]}
          </p>
        )}
      </div>

      <Button
        id="login-submit"
        type="submit"
        className="w-full mt-1"
        loading={isPending}
        disabled={isPending}
      >
        Sign In
      </Button>
    </form>
  );
}
