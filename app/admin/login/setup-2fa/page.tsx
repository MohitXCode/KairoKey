import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin/session";
import { getQRCodeURL, getTOTPSecret } from "@/lib/admin/totp";
import { SetupForm } from "./setup-form";

export const dynamic = "force-dynamic";

export default async function Setup2FAPage() {
  // Must be partially logged in
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.totpVerified) redirect("/admin/dashboard");

  const qrUrl = getQRCodeURL();
  const secret = getTOTPSecret();

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#0a0908] px-4">
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-[#2a2724] bg-[#141210] mb-4">
            <span className="text-xl">🔐</span>
          </div>
          <h1 className="text-lg font-display text-[#e8e4e0] mb-1">
            Set Up Two-Factor Auth
          </h1>
          <p className="text-xs font-mono text-[#6b6560] leading-relaxed">
            This is a one-time setup. Scan the QR code with Google Authenticator, Authy, or any TOTP app.
          </p>
        </div>

        <div className="border border-[#2a2724] bg-[#0f0e0c] rounded p-6 flex flex-col gap-5">
          {/* QR Code */}
          <div className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrUrl}
              alt="TOTP QR Code — scan with your authenticator app"
              width={200}
              height={200}
              className="rounded border border-[#2a2724] bg-white p-1"
            />
          </div>

          {/* Manual key */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono text-[#6b6560] uppercase tracking-widest">
              Can&apos;t scan? Enter this key manually:
            </span>
            <div className="bg-[#141210] border border-[#2a2724] rounded px-3 py-2.5">
              <code className="text-xs font-mono text-[#9a948e] break-all tracking-wider">
                {secret.match(/.{1,4}/g)?.join(" ")}
              </code>
            </div>
            <span className="text-[10px] font-mono text-[#4a4540]">
              Algorithm: SHA-1 · Digits: 6 · Period: 30s
            </span>
          </div>

          {/* Steps */}
          <ol className="flex flex-col gap-1.5 text-[11px] font-mono text-[#6b6560]">
            <li>1. Open your authenticator app</li>
            <li>2. Scan the QR code or enter the key above</li>
            <li>3. Enter the 6-digit code below to confirm</li>
          </ol>

          {/* Verification form */}
          <SetupForm />
        </div>

        <p className="mt-4 text-center text-[10px] font-mono text-[#3a3530]">
          2FA is required for all future admin logins · KairoKey
        </p>
      </div>
    </main>
  );
}
