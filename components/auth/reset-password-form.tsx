"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { resetPasswordAction, type AuthState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { validatePassword } from "@/lib/password-policy";
import { cn } from "@/lib/utils";
import { CheckCircle } from "lucide-react";

const STRENGTH_COLORS = {
  weak: "bg-destructive",
  fair: "bg-amber-500",
  strong: "bg-emerald-500",
  "very-strong": "bg-emerald-400",
};
const STRENGTH_WIDTHS = {
  weak: "w-1/4",
  fair: "w-2/4",
  strong: "w-3/4",
  "very-strong": "w-full",
};

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    resetPasswordAction,
    {}
  );
  const [password, setPassword] = useState("");
  const passwordStrength = password ? validatePassword(password) : null;

  useEffect(() => {
    if (state.success) {
      const t = setTimeout(() => router.push("/login"), 2500);
      return () => clearTimeout(t);
    }
  }, [state.success, router]);

  if (state.success) {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <div className="flex items-center justify-center w-12 h-12 rounded-full border border-border bg-accent">
          <CheckCircle size={20} className="text-emerald-500" />
        </div>
        <div>
          <p className="font-medium text-foreground mb-1">Password updated!</p>
          <p className="text-sm text-muted-foreground">
            Redirecting you to sign in...
          </p>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {/* Pass the signed token as a hidden field */}
      <input type="hidden" name="token" value={token} />

      {state.error && (
        <div className="callout callout-error text-sm" role="alert" aria-live="polite">
          {state.error}
          {state.error.includes("expired") && (
            <a href="/forgot-password" className="block mt-1 underline underline-offset-2 text-xs">
              Request a new reset link
            </a>
          )}
        </div>
      )}

      {/* New password */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="reset-password" className="text-sm font-medium">
          New Password
        </label>
        <Input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Min. 10 chars with number & symbol"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={cn(state.fieldErrors?.password && "border-destructive")}
        />
        {password.length > 0 && passwordStrength && (
          <div className="mt-1">
            <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  STRENGTH_COLORS[passwordStrength.strength],
                  STRENGTH_WIDTHS[passwordStrength.strength]
                )}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1 capitalize">
              {passwordStrength.strength.replace("-", " ")}
            </p>
          </div>
        )}
        {state.fieldErrors?.password && (
          <ul className="text-xs text-destructive space-y-0.5" role="alert">
            {state.fieldErrors.password.map((err) => <li key={err}>• {err}</li>)}
          </ul>
        )}
      </div>

      {/* Confirm password */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="reset-confirm" className="text-sm font-medium">
          Confirm Password
        </label>
        <Input
          id="reset-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat your new password"
          required
          className={cn(state.fieldErrors?.confirmPassword && "border-destructive")}
        />
        {state.fieldErrors?.confirmPassword && (
          <p className="text-xs text-destructive" role="alert">
            {state.fieldErrors.confirmPassword[0]}
          </p>
        )}
      </div>

      <Button
        id="reset-submit"
        type="submit"
        className="w-full mt-1"
        loading={isPending}
        disabled={isPending}
      >
        Update Password
      </Button>
    </form>
  );
}