"use client";

import { useActionState, useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { setupTOTPAction, type Setup2FAState } from "./actions";

export type Setup2FAPayload = { code: string };

const initial: Setup2FAState = {};

export function SetupForm() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState<Setup2FAState, Setup2FAPayload>(
    setupTOTPAction,
    initial
  );
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function handleDigit(i: number, v: string) {
    const d = v.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = d;
    setDigits(next);
    if (d && i < 5) refs.current[i + 1]?.focus();
  }

  function handleKey(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const next = Array(6).fill("").map((_, i) => pasted[i] ?? "");
    setDigits(next);
    refs.current[Math.min(pasted.length, 5)]?.focus();
  }

  const code = digits.join("");

  // Navigate when the action returns a redirect URL
  useEffect(() => {
    if (state.redirect) {
      router.push(state.redirect);
    }
  }, [state.redirect, router]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    formAction({ code });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {state.error && (
        <div className="px-3 py-2 border border-red-900/60 bg-red-950/30 rounded text-xs text-red-400 font-mono">
          {state.error}
        </div>
      )}

      <div className="flex justify-center gap-2" onPaste={handlePaste}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => { refs.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={d}
            onChange={(e) => handleDigit(i, e.target.value)}
            onKeyDown={(e) => handleKey(i, e)}
            aria-label={`Digit ${i + 1}`}
            className="w-10 h-12 text-center text-lg font-mono bg-[#141210] border border-[#2a2724] rounded text-[#e8e4e0] focus:outline-none focus:ring-1 focus:ring-[#4a4540] focus:border-[#4a4540] transition-colors"
          />
        ))}
      </div>

      <button
        type="submit"
        disabled={isPending || code.length < 6}
        className="w-full py-2.5 rounded bg-[#e8e4e0] text-[#141210] text-xs font-mono tracking-widest uppercase hover:bg-[#d4d0cc] transition-colors disabled:opacity-40"
      >
        {isPending ? "Verifying…" : "Confirm & Enable 2FA →"}
      </button>
    </form>
  );
}
