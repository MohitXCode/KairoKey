"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers, cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkAuthRateLimit, checkSignupIPRateLimit, checkSignupEmailRateLimit, checkPasswordResetEmailRateLimit, getIP } from "@/lib/rate-limit";
import { validateEmail } from "@/lib/auth/email-validator";
import { verifyTurnstile } from "@/lib/auth/turnstile";
import { validatePassword } from "@/lib/password-policy";
import { sendOTPEmail, sendWelcomeEmail, sendPasswordResetEmail, sendPasswordChangedEmail } from "@/lib/email/resend";
import { generateOTP, hashOTP, verifyOTP } from "@/lib/otp";
import { encryptSession, decryptSession } from "@/lib/session-crypto";
import { createAdminClient } from "@/lib/supabase/admin";

// ── Zod schemas ─────────────────────────────────────────────

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const signupStep1Schema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(10, "Password must be at least 10 characters"),
  displayName: z.string().min(1, "Display name is required").max(50, "Display name too long"),
});

// ── Types ────────────────────────────────────────────────────

export type AuthState = {
  step?: "details" | "verify";
  email?: string;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
};

const PENDING_COOKIE = "kk_pending_signup";

// ── Login Action ─────────────────────────────────────────────

export async function loginAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const headersList = await headers();
  const ip = getIP(headersList);
  const rateLimit = checkAuthRateLimit(ip);

  if (!rateLimit.success) {
    return { error: "Too many login attempts. Please try again in 15 minutes." };
  }

  const rawData = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = loginSchema.safeParse(rawData);
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { email, password } = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "Invalid email or password." };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

// ── Signup Step 1: Send OTP ──────────────────────────────────

export async function sendOTPAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const headersList = await headers();
  const ip = getIP(headersList);

  // ── Cloudflare Turnstile bot check (first, cheapest check) ──
  const turnstileToken = formData.get("cf-turnstile-response") as string | null;
  const turnstile = await verifyTurnstile(turnstileToken, ip);
  if (!turnstile.success) {
    return { error: turnstile.error ?? "Security check failed. Please refresh and try again." };
  }

  // ── Signup IP rate limit (3/IP/hr) ──
  const ipLimit = checkSignupIPRateLimit(ip);
  if (!ipLimit.success) {
    return { error: "Too many signup attempts from your network. Please try again in 1 hour." };
  }

  const rawData = {
    email: formData.get("email"),
    password: formData.get("password"),
    displayName: formData.get("displayName"),
  };

  const parsed = signupStep1Schema.safeParse(rawData);
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  // ── Email validation: block disposable, aliases, normalize Gmail ──
  const emailCheck = validateEmail(parsed.data.email);
  if (!emailCheck.valid) {
    return { fieldErrors: { email: [emailCheck.error ?? "Invalid email address."] } };
  }

  // Use normalized email (deduplicates Gmail aliases/dots)
  const email = emailCheck.normalized;
  const { password, displayName } = parsed.data;

  // ── Per-email rate limit (2 attempts/email/24hr) ──
  const emailLimit = checkSignupEmailRateLimit(email);
  if (!emailLimit.success) {
    return { error: "Too many signup attempts for this email. Please try again tomorrow." };
  }

  // Password policy check
  const policyResult = validatePassword(password);
  if (!policyResult.valid) {
    return { fieldErrors: { password: policyResult.errors } };
  }

  // Generate OTP
  const otp = generateOTP();
  const otpHash = hashOTP(otp);
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

  // Encrypt pending session into cookie (no DB needed)
  const sessionToken = encryptSession({ email, displayName, password, otpHash, expiresAt });

  // Set httpOnly cookie
  const cookieStore = await cookies();
  cookieStore.set(PENDING_COOKIE, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600, // 10 min
    path: "/",
  });

  // ── DEV BYPASS: OTP email disabled for local testing (Resend domain not verified) ──
  // Re-enable by uncommenting the block below and removing the early return.
  //
  // const emailResult = await sendOTPEmail(email, displayName, otp);
  // if (!emailResult.success) {
  //   return {
  //     step: "details",
  //     error: "Failed to send verification email. Please check your email address and try again.",
  //   };
  // }

  return { step: "verify", email };
}

// ── Signup Step 2: Verify OTP & Create Account ───────────────

export async function verifyOTPAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const headersList = await headers();
  const ip = getIP(headersList);
  const rateLimit = checkAuthRateLimit(ip);

  if (!rateLimit.success) {
    return { step: "verify", error: "Too many attempts. Please try again later." };
  }

  const otp = String(formData.get("otp") ?? "").trim();
  if (!/^\d{6}$/.test(otp)) {
    return { step: "verify", error: "Please enter the 6-digit code from your email." };
  }

  // Read pending session cookie
  const cookieStore = await cookies();
  const token = cookieStore.get(PENDING_COOKIE)?.value;
  if (!token) {
    return {
      step: "details",
      error: "Session expired. Please start the signup process again.",
    };
  }

  const session = decryptSession(token);
  if (!session) {
    return { step: "details", error: "Invalid session. Please start the signup process again." };
  }

  const { email, displayName, password, otpHash, expiresAt } = session as {
    email: string;
    displayName: string;
    password: string;
    otpHash: string;
    expiresAt: number;
  };

  // Check expiry
  if (Date.now() > expiresAt) {
    cookieStore.delete(PENDING_COOKIE);
    return { step: "details", error: "Verification code expired. Please request a new one." };
  }

  // ── DEV BYPASS: OTP hash check disabled for local testing ──
  // Re-enable by uncommenting the block below.
  //
  // if (!verifyOTP(otp, otpHash)) {
  //   return { step: "verify", email, error: "Incorrect code. Please try again." };
  // }

  // OTP verified — create Supabase account
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
    },
  });

  if (error) {
    console.error("[verifyOTPAction] Supabase signUp error:", error.message);
    if (error.message.toLowerCase().includes("already registered")) {
      return { step: "details", error: "An account with this email already exists. Please sign in." };
    }
    return { step: "verify", email, error: "Account creation failed. Please try again." };
  }

  // Clear pending cookie
  cookieStore.delete(PENDING_COOKIE);

  // Send welcome email (non-blocking)
  void sendWelcomeEmail(email, displayName);

  return { success: true };
}

// ── Logout Action ─────────────────────────────────────────────

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

// -- Forgot Password: generate signed token, send via Resend

export async function sendPasswordResetAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const headersList = await headers();
  const ip = getIP(headersList);

  // [1] IP rate limit (5/IP/15min)
  const ipRl = checkAuthRateLimit(ip);
  if (!ipRl.success) {
    return { error: "Too many attempts. Please try again in 15 minutes." };
  }

  const email = (formData.get("email") as string | null)?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { fieldErrors: { email: ["Please enter a valid email address."] } };
  }

  // [2] Per-email rate limit (1 reset email/hour)
  // Prevents attacker from spamming victim's inbox with reset emails
  const emailRl = checkPasswordResetEmailRateLimit(email);
  if (!emailRl.success) {
    // Still return success to prevent enumeration — just don't send
    return { success: true, email };
  }

  const admin = createAdminClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  // [3] Look up user via profiles table (avoids loading all auth.users)
  const { data: profile } = await admin
    .from("profiles")
    .select("user_id")
    .eq("email", email)
    .maybeSingle();

  if (profile?.user_id) {
    // [4] Get current user to read pw_reset_invalidated_at from metadata
    const { data: { user } } = await admin.auth.admin.getUserById(profile.user_id);

    if (user) {
      const issuedAt = Date.now();

      // [5] Token includes issuedAt — used to enforce single-use after reset
      const token = encryptSession({
        userId: user.id,
        email: user.email,
        issuedAt,
        expiresAt: issuedAt + 30 * 60 * 1000, // 30 minutes
      });

      const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(token)}`;
      await sendPasswordResetEmail(email, resetUrl);
    }
  }

  // Always succeed — prevents email enumeration
  return { success: true, email };
}


// -- Reset Password: verify signed token, update via admin client

export async function resetPasswordAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const token = formData.get("token") as string | null;
  const password = formData.get("password") as string | null;
  const confirm = formData.get("confirmPassword") as string | null;

  if (!token) {
    return { error: "Invalid or missing reset link. Please request a new one." };
  }

  if (!password || !confirm) {
    return { error: "Please fill in all fields." };
  }

  if (password !== confirm) {
    return { fieldErrors: { confirmPassword: ["Passwords do not match."] } };
  }

  const policyResult = validatePassword(password);
  if (!policyResult.valid) {
    return { fieldErrors: { password: policyResult.errors } };
  }

  // [1] Decrypt and verify the signed token
  const payload = decryptSession(token);
  if (
    !payload ||
    typeof payload.userId !== "string" ||
    typeof payload.expiresAt !== "number" ||
    typeof payload.issuedAt !== "number"
  ) {
    return { error: "Invalid reset link. Please request a new one." };
  }

  // [2] Check expiry (30 min)
  if (Date.now() > payload.expiresAt) {
    return { error: "This reset link has expired (30 min limit). Please request a new one." };
  }

  const admin = createAdminClient();

  // [3] Check single-use: token must have been issued AFTER the last invalidation
  // After each successful reset, we stamp pw_reset_invalidated_at in user_metadata.
  // Any token issued before that stamp is permanently dead.
  const { data: { user: currentUser }, error: lookupErr } =
    await admin.auth.admin.getUserById(payload.userId);

  if (lookupErr || !currentUser) {
    return { error: "Account not found. Please request a new reset link." };
  }

  const invalidatedAt: number =
    (currentUser.user_metadata?.pw_reset_invalidated_at as number) ?? 0;

  if (payload.issuedAt <= invalidatedAt) {
    // Token was issued before (or at the same time as) last use — replay blocked
    return {
      error: "This reset link has already been used. Please request a new one.",
    };
  }

  // [4] Update password
  const { error: updateErr } = await admin.auth.admin.updateUserById(
    payload.userId,
    { password }
  );

  if (updateErr) {
    console.error("[resetPasswordAction] updateUserById error:", updateErr.message);
    return { error: "Failed to update password. Please try again." };
  }

  // [5] Invalidate this token (and all previously issued tokens)
  // Stamp pw_reset_invalidated_at = now — any token with issuedAt <= this is dead
  await admin.auth.admin.updateUserById(payload.userId, {
    user_metadata: {
      ...currentUser.user_metadata,
      pw_reset_invalidated_at: Date.now(),
    },
  });

  // [6] Send "password changed" notification to user's inbox
  // Alerts them immediately if this was an attacker who got hold of their link
  const userEmail = currentUser.email;
  if (userEmail) {
    void sendPasswordChangedEmail(userEmail);
  }

  return { success: true };
}
