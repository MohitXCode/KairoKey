import { createHmac } from "crypto";
import { deriveTOTPSecret } from "./session";

// ── Base32 decoder ───────────────────────────────────────────

function base32Decode(input: string): Buffer {
  const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = input.toUpperCase().replace(/=+$/, "").replace(/\s/g, "");
  const out: number[] = [];
  let buf = 0;
  let bits = 0;
  for (const ch of clean) {
    const idx = alpha.indexOf(ch);
    if (idx < 0) continue;
    buf = (buf << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((buf >> bits) & 0xff);
    }
  }
  return Buffer.from(out);
}

// ── HOTP (RFC 4226) ─────────────────────────────────────────

function hotp(secretB32: string, counter: number): string {
  const key = base32Decode(secretB32);
  const msg = Buffer.alloc(8);
  // Write counter as big-endian 64-bit (BigInt for correctness)
  msg.writeBigInt64BE(BigInt(counter), 0);
  const mac = createHmac("sha1", key).update(msg).digest();
  const offset = mac[mac.length - 1] & 0x0f;
  const code =
    ((mac[offset] & 0x7f) << 24) |
    ((mac[offset + 1] & 0xff) << 16) |
    ((mac[offset + 2] & 0xff) << 8) |
    (mac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

// ── TOTP (RFC 6238) ─────────────────────────────────────────

const STEP = 30; // seconds
const WINDOW = 1; // ±1 counter tolerance for clock skew

/** Verify a 6-digit TOTP code against the derived admin secret */
export function verifyTOTP(token: string): boolean {
  const secret = deriveTOTPSecret();
  const T = Math.floor(Date.now() / 1000 / STEP);
  const clean = token.trim().replace(/\s/g, "");
  for (let i = -WINDOW; i <= WINDOW; i++) {
    if (hotp(secret, T + i) === clean) return true;
  }
  return false;
}

/** Returns the otpauth:// URI for QR code scanning */
export function getTOTPUri(): string {
  const secret = deriveTOTPSecret();
  const label = encodeURIComponent("KairoKey Admin");
  const issuer = encodeURIComponent("KairoKey");
  return `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=${STEP}`;
}

/** Returns the raw base32 secret for manual entry */
export function getTOTPSecret(): string {
  return deriveTOTPSecret();
}

/** QR code image URL via qrserver.com (no extra npm dependency) */
export function getQRCodeURL(): string {
  const uri = getTOTPUri();
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(uri)}&margin=16`;
}
