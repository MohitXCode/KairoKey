"use client";

import { useActionState, useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { adminLoginAction, type AdminLoginState, type AdminLoginPayload } from "./actions";
import { Keyboard, Eye, EyeOff, Shield } from "lucide-react";

const initial: AdminLoginState = {};

export default function AdminLoginPage() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState<AdminLoginState, AdminLoginPayload>(
    adminLoginAction,
    initial
  );
  const [showPass, setShowPass] = useState(false);

  // Navigate when the action returns a redirect URL
  useEffect(() => {
    if (state.redirect) {
      router.push(state.redirect);
    }
  }, [state.redirect, router]);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const digitRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Controlled state — source of truth for form values
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const showTOTP = state.showTOTP ?? false;
  const totpCode = digits.join("");

  function handleDigit(i: number, v: string) {
    const d = v.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = d;
    setDigits(next);
    if (d && i < 5) digitRefs.current[i + 1]?.focus();
  }

  function handleKey(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) digitRefs.current[i - 1]?.focus();
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const next = Array(6).fill("").map((_, i) => pasted[i] ?? "");
    setDigits(next);
    digitRefs.current[Math.min(pasted.length, 5)]?.focus();
  }

  // Call the server action with a plain object — no FormData serialization involved
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    formAction({
      username,
      password,
      totp: showTOTP ? totpCode : undefined,
    });
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#0a0908] px-4">
      <div className="w-full max-w-xs">
        {/* Brand */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-7 h-7 rounded border border-[#2a2724] flex items-center justify-center bg-[#141210]">
            <Keyboard size={13} className="text-[#9a948e]" />
          </div>
          <span className="font-mono text-sm text-[#6b6560] tracking-widest uppercase">
            KairoKey Admin
          </span>
        </div>

        <div className="border border-[#2a2724] bg-[#0f0e0c] rounded p-6">
          <div className="flex items-center gap-2 mb-5">
            <Shield size={14} className="text-[#4a4540]" />
            <h1 className="text-sm font-mono text-[#9a948e] tracking-wide">
              {showTOTP ? "Two-Factor Verification" : "Admin Sign In"}
            </h1>
          </div>

          {state.error && (
            <div className="mb-4 px-3 py-2 border border-red-900/60 bg-red-950/30 rounded text-xs text-red-400 font-mono">
              {state.error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {/* Credentials step */}
            {!showTOTP && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-mono text-[#6b6560] uppercase tracking-widest">
                    Username
                  </label>
                  <input
                    type="text"
                    autoComplete="username"
                    autoFocus
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="bg-[#141210] border border-[#2a2724] rounded px-3 py-2.5 text-sm font-mono text-[#e8e4e0] placeholder-[#3a3530] focus:outline-none focus:ring-1 focus:ring-[#4a4540]"
                    placeholder="admin username"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-mono text-[#6b6560] uppercase tracking-widest">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-[#141210] border border-[#2a2724] rounded px-3 py-2.5 pr-9 text-sm font-mono text-[#e8e4e0] placeholder-[#3a3530] focus:outline-none focus:ring-1 focus:ring-[#4a4540]"
                      placeholder="••••••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4a4540] hover:text-[#9a948e] transition-colors"
                    >
                      {showPass ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* TOTP step */}
            {showTOTP && (
              <>
                <p className="text-xs text-[#6b6560] font-mono text-center mb-1 leading-relaxed">
                  Enter the 6-digit code from your authenticator app
                </p>

                <div className="flex justify-center gap-2" onPaste={handlePaste}>
                  {digits.map((d, i) => (
                    <input
                      key={i}
                      ref={(el) => { digitRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={d}
                      autoFocus={i === 0}
                      onChange={(e) => handleDigit(i, e.target.value)}
                      onKeyDown={(e) => handleKey(i, e)}
                      className="w-10 h-12 text-center text-lg font-mono bg-[#141210] border border-[#2a2724] rounded text-[#e8e4e0] focus:outline-none focus:ring-1 focus:ring-[#4a4540]"
                    />
                  ))}
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={isPending || (showTOTP && totpCode.length < 6)}
              className="mt-1 w-full py-2.5 rounded bg-[#e8e4e0] text-[#141210] text-xs font-mono tracking-widest uppercase hover:bg-[#d4d0cc] transition-colors disabled:opacity-50"
            >
              {isPending
                ? showTOTP
                  ? "Verifying…"
                  : "Signing in…"
                : showTOTP
                ? "Verify →"
                : "Sign In →"}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-[10px] font-mono text-[#3a3530]">
          Admin access only · KairoKey
        </p>
      </div>
    </main>
  );
}
