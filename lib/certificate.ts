/**
 * KairoKey Certificate ID utilities — server-side only
 *
 * Format: KK-{userId8}-{YYYYMM}-{hmac8}
 *   userId8  : first 8 hex chars of userId UUID (no dashes)
 *   YYYYMM   : issue year+month  (e.g. "202606")
 *   hmac8    : first 8 hex chars of HMAC-SHA256(secret, userId:YYYYMM)
 *
 * No database row is created.  Verification re-derives the HMAC on-demand.
 */

import { createHmac, timingSafeEqual } from "crypto";

const SECRET =
  process.env.CERTIFICATE_SECRET ?? "kairokey-default-cert-secret-change-me";

/** Current issue month in "YYYYMM" format (UTC). */
export function currentYearMonth(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Derive the 8-char hex HMAC for a given userId + yearMonth. */
function deriveHmac(userId: string, yearMonth: string): string {
  return createHmac("sha256", SECRET)
    .update(`${userId}:${yearMonth}`)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();
}

/** Generate the cert ID for a user (deterministic per user per month). */
export function generateCertId(userId: string): string {
  const ym       = currentYearMonth();
  const prefix   = userId.replace(/-/g, "").slice(0, 8).toUpperCase();
  const sig      = deriveHmac(userId, ym);
  return `KK-${prefix}-${ym}-${sig}`;
}

/** Parse a cert ID string.  Returns null if the format is wrong. */
export function parseCertId(
  raw: string
): { userPrefix: string; yearMonth: string; sig: string } | null {
  const m = raw
    .toUpperCase()
    .trim()
    .match(/^KK-([0-9A-F]{8})-(\d{6})-([0-9A-F]{8})$/);
  if (!m) return null;
  return { userPrefix: m[1], yearMonth: m[2], sig: m[3] };
}

/**
 * Verify that a cert ID is authentic for the given userId + yearMonth.
 * Uses timing-safe comparison to prevent timing attacks.
 */
export function verifyCertId(
  certId: string,
  userId: string,
  yearMonth: string
): boolean {
  const parsed = parseCertId(certId);
  if (!parsed) return false;

  const expectedPrefix = userId.replace(/-/g, "").slice(0, 8).toUpperCase();
  if (parsed.userPrefix !== expectedPrefix) return false;
  if (parsed.yearMonth  !== yearMonth)      return false;

  const expectedSig = deriveHmac(userId, yearMonth);
  // Timing-safe comparison
  try {
    return timingSafeEqual(
      Buffer.from(parsed.sig,   "utf8"),
      Buffer.from(expectedSig, "utf8")
    );
  } catch {
    return false;
  }
}
