import { randomInt, createHash, timingSafeEqual } from "crypto";

/** Generate a cryptographically random 6-digit OTP string */
export function generateOTP(): string {
  return String(randomInt(100000, 999999));
}

/** SHA-256 hash the OTP — stored in cookie, never in plaintext */
export function hashOTP(otp: string): string {
  return createHash("sha256").update(otp).digest("hex");
}

/** Constant-time compare using timingSafeEqual to prevent timing attacks */
export function verifyOTP(submitted: string, storedHash: string): boolean {
  const submittedHash = hashOTP(submitted.trim());
  // Both hashes are always 64-char hex strings — safe for timingSafeEqual
  return timingSafeEqual(Buffer.from(submittedHash, "hex"), Buffer.from(storedHash, "hex"));
}
