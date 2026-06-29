"use client";

import { useActionState, useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { sendOTPAction, verifyOTPAction, type AuthState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { validatePassword } from "@/lib/password-policy";
import { cn } from "@/lib/utils";
import { Mail, ArrowRight, RotateCcw } from "lucide-react";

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

// ── Step 1: Details form ────────────────────────────────────

function DetailsStep() {
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    sendOTPAction,
    {}
  );
  const [password, setPassword] = useState("");
  const passwordStrength = password ? validatePassword(password) : null;

  // If OTP was sent, show the verify step
  if (state.step === "verify" && state.email) {
    return <VerifyStep email={state.email} />;
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.error && (
        <div className="callout callout-error text-sm" role="alert" aria-live="polite">
          {state.error}
        </div>
      )}

      {/* Display Name */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="signup-name" className="text-sm font-medium">Display Name</label>
        <Input
          id="signup-name"
          name="displayName"
          type="text"
          autoComplete="name"
          placeholder="Your name"
          required
          className={cn(state.fieldErrors?.displayName && "border-destructive")}
        />
        {state.fieldErrors?.displayName && (
          <p className="text-xs text-destructive" role="alert">{state.fieldErrors.displayName[0]}</p>
        )}
      </div>

      {/* Email */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="signup-email" className="text-sm font-medium">Email</label>
        <Input
          id="signup-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          className={cn(state.fieldErrors?.email && "border-destructive")}
        />
        {state.fieldErrors?.email && (
          <p className="text-xs text-destructive" role="alert">{state.fieldErrors.email[0]}</p>
        )}
      </div>

      {/* Password */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="signup-password" className="text-sm font-medium">Password</label>
        <Input
          id="signup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Min. 10 chars with number & symbol"
          required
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

      {/* Cloudflare Turnstile — renders a smart CAPTCHA widget */}
      {/* Site key is intentionally public — safe to hardcode */}
      <div
        className="cf-turnstile"
        data-sitekey="0x4AAAAAADroE21v4XPyUVnc"
        data-theme="dark"
        data-size="flexible"
      />

      <Button
        id="signup-send-otp"
        type="submit"
        className="w-full mt-1 gap-2"
        loading={isPending}
        disabled={isPending}
      >
        <Mail size={14} />
        Send Verification Code
      </Button>

      <p className="text-xs text-muted-foreground text-center leading-relaxed">
        We&apos;ll email you a 6-digit code to verify your address.
      </p>

      <p className="text-xs text-muted-foreground text-center leading-relaxed">
        By signing up you agree to our{" "}
        <a href="/terms" className="underline underline-offset-2">Terms</a>{" "}
        and{" "}
        <a href="/privacy" className="underline underline-offset-2">Privacy Policy</a>.
      </p>
    </form>
  );
}

// ── Step 2: OTP verification ────────────────────────────────

function VerifyStep({ email }: { email: string }) {
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    verifyOTPAction,
    { step: "verify", email }
  );
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();

  // Account created — redirect to onboarding
  useEffect(() => {
    if (state.success) {
      router.push("/onboarding");
    }
  }, [state.success, router]);

  if (state.success) {
    return (
      <div className="callout callout-success text-sm text-center py-6" role="status">
        <p className="font-medium text-base mb-2">Account created! ✓</p>
        <p className="text-muted-foreground">
          Redirecting you to set up your profile…
        </p>
      </div>
    );
  }

  // Expired / invalid session → show details step again
  if (state.step === "details") {
    return <DetailsStep />;
  }

  const handleDigitChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, "").slice(-1);
    const newDigits = [...digits];
    newDigits[index] = cleaned;
    setDigits(newDigits);
    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newDigits = [...digits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = pasted[i] ?? "";
    }
    setDigits(newDigits);
    const nextEmpty = newDigits.findIndex((d) => !d);
    inputRefs.current[nextEmpty === -1 ? 5 : nextEmpty]?.focus();
  };

  const otpValue = digits.join("");

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {/* Hidden OTP value */}
      <input type="hidden" name="otp" value={otpValue} />

      {/* Info */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-border bg-accent mb-3">
          <Mail size={18} className="text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          We sent a 6-digit code to
          <br />
          <span className="text-foreground font-medium">{email}</span>
        </p>
      </div>

      {/* Error */}
      {state.error && (
        <div className="callout callout-error text-sm" role="alert" aria-live="polite">
          {state.error}
        </div>
      )}

      {/* OTP digit inputs */}
      <div className="flex justify-center gap-2" onPaste={handlePaste}>
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => { inputRefs.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleDigitChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            aria-label={`Digit ${i + 1}`}
            className={cn(
              "w-11 h-14 text-center text-xl font-mono rounded border transition-colors",
              "bg-background border-border text-foreground",
              "focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent",
              digit && "border-foreground/40"
            )}
          />
        ))}
      </div>

      <Button
        id="signup-verify-otp"
        type="submit"
        className="w-full gap-2"
        loading={isPending}
        disabled={isPending || otpValue.length < 6}
      >
        <ArrowRight size={14} />
        Verify &amp; Create Account
      </Button>

      {/* Resend / Back */}
      <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
        <span>Didn&apos;t receive it?</span>
        <a
          href="/signup"
          className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground transition-colors"
        >
          <RotateCcw size={11} />
          Start over
        </a>
      </div>
    </form>
  );
}

// ── Exported component ───────────────────────────────────────

export function SignupForm() {
  return (
    <>
      {/* Load Turnstile script once, async */}
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="lazyOnload"
      />
      <DetailsStep />
    </>
  );
}
