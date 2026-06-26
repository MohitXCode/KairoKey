/**
 * lib/auth/turnstile.ts
 *
 * Server-side Cloudflare Turnstile token verification.
 * Called from the signup server action before processing.
 */

export interface TurnstileVerifyResult {
  success: boolean;
  error?: string;
}

/**
 * Verifies a Cloudflare Turnstile challenge token.
 * @param token  - the cf-turnstile-response value from the submitted form
 * @param ip     - the user IP address (optional, improves accuracy)
 */
export async function verifyTurnstile(
  token: string | null | undefined,
  ip?: string
): Promise<TurnstileVerifyResult> {
  // Skip in development — widget won't load on localhost without CF domain setup
  if (process.env.NODE_ENV !== "production") {
    return { success: true };
  }

  const secret = process.env.CF_TURNSTILE_SECRET_KEY;

  if (!secret) {
    console.warn("[turnstile] CF_TURNSTILE_SECRET_KEY not set — skipping");
    return { success: true };
  }

  if (!token) {
    return { success: false, error: "Security check missing. Please refresh and try again." };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      ...(ip ? { remoteip: ip } : {}),
    });

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      }
    );

    const data = await res.json() as { success: boolean; "error-codes"?: string[] };

    if (!data.success) {
      console.warn("[turnstile] Verification failed:", data["error-codes"]);
      return { success: false, error: "Security check failed. Please refresh and try again." };
    }

    return { success: true };
  } catch (err) {
    console.error("[turnstile] Network error:", err);
    return { success: true }; // Fail open on network error
  }
}