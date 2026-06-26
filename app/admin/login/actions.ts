"use server";

import { z } from "zod";
import {
  setAdminSession,
  setPartialAdminSession,
  clearAdminSession,
  isTOTPConfigured,
} from "@/lib/admin/session";
import { verifyTOTP } from "@/lib/admin/totp";
import { redirect } from "next/navigation";

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
  totp: z.string().optional(),
});

export type AdminLoginState = {
  error?: string;
  showTOTP?: boolean;
  redirect?: string; // client navigates here on success
};

// Plain object payload — avoids FormData serialization issues with Next.js 16 / Turbopack
export type AdminLoginPayload = {
  username: string;
  password: string;
  totp?: string;
};

export async function adminLoginAction(
  _prev: AdminLoginState,
  payload: AdminLoginPayload
): Promise<AdminLoginState> {
  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) return { error: "Please fill in all fields." };

  const { username, password, totp } = parsed.data;
  const adminUser = process.env.ADMIN_USERNAME;
  const adminPass = process.env.ADMIN_PASSWORD;

  // Validate credentials
  if (username !== adminUser || password !== adminPass) {
    // Small delay to prevent timing attacks
    await new Promise((r) => setTimeout(r, 300));
    return { error: "Invalid username or password." };
  }

  const totpConfigured = isTOTPConfigured();

  if (!totpConfigured) {
    // First login — create partial session, tell client to navigate to setup
    await setPartialAdminSession(username);
    return { redirect: "/admin/login/setup-2fa" };
  }

  // 2FA is configured — require TOTP code
  if (!totp) {
    return { showTOTP: true };
  }

  if (!verifyTOTP(totp)) {
    return { showTOTP: true, error: "Invalid verification code. Try again." };
  }

  // All good — create full session, tell client to navigate to dashboard
  await setAdminSession(username, true);
  return { redirect: "/admin/dashboard" };
}

export async function adminLogoutAction(): Promise<void> {
  await clearAdminSession();
  redirect("/admin/login");
}
