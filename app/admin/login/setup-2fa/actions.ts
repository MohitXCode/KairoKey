"use server";

import { redirect } from "next/navigation";
import { getAdminSession, setAdminSession, markTOTPConfigured } from "@/lib/admin/session";
import { verifyTOTP } from "@/lib/admin/totp";

export type Setup2FAState = { error?: string; redirect?: string };
export type Setup2FAPayload = { code: string };

export async function setupTOTPAction(
  _prev: Setup2FAState,
  payload: Setup2FAPayload
): Promise<Setup2FAState> {
  // Must have a partial admin session (logged in with credentials but TOTP not yet verified)
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.adminId !== process.env.ADMIN_USERNAME) redirect("/admin/login");

  const code = String(payload.code ?? "").trim().replace(/\s/g, "");

  if (!/^\d{6}$/.test(code)) {
    return { error: "Enter the 6-digit code from your authenticator app." };
  }

  if (!verifyTOTP(code)) {
    return { error: "Code incorrect or expired. Make sure your app clock is synced and try again." };
  }

  // Mark 2FA as permanently configured (writes .admin-2fa-configured file)
  markTOTPConfigured();

  // Upgrade session to fully verified, tell client to navigate
  await setAdminSession(session.adminId, true);
  return { redirect: "/admin/dashboard" };
}
