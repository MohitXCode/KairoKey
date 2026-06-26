import { createCipheriv, createDecipheriv, randomBytes, createHmac } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "kk_admin_session";
const SESSION_HOURS = 8;
const ALGO = "aes-256-gcm";

function getKey(): Buffer {
  const secret = process.env.ADMIN_SESSION_SECRET ?? "admin-secret-please-change-me!!";
  return Buffer.from(secret.padEnd(32, "0").slice(0, 32));
}

export interface AdminSession {
  adminId: string;
  totpVerified: boolean;
  expiresAt: number;
}

function encrypt(data: object): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, getKey(), iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString("hex"), tag.toString("hex"), enc.toString("hex")].join(".");
}

function decrypt(token: string): object | null {
  try {
    const [ivH, tagH, encH] = token.split(".");
    const decipher = createDecipheriv(ALGO, getKey(), Buffer.from(ivH, "hex"));
    decipher.setAuthTag(Buffer.from(tagH, "hex"));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(encH, "hex")),
      decipher.final(),
    ]);
    return JSON.parse(dec.toString("utf8"));
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const data = decrypt(token) as AdminSession | null;
  if (!data) return null;
  if (Date.now() > data.expiresAt) return null;
  if (data.adminId !== process.env.ADMIN_USERNAME) return null;

  return data;
}

export async function setAdminSession(
  adminId: string,
  totpVerified: boolean
): Promise<void> {
  const session: AdminSession = {
    adminId,
    totpVerified,
    expiresAt: Date.now() + SESSION_HOURS * 60 * 60 * 1000,
  };
  const store = await cookies();
  store.set(COOKIE_NAME, encrypt(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: SESSION_HOURS * 60 * 60,
    path: "/",
  });
}

export async function clearAdminSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/** Partial session used during 2FA setup — not fully verified yet */
export async function setPartialAdminSession(adminId: string): Promise<void> {
  return setAdminSession(adminId, false);
}

/** Derive a deterministic TOTP secret from the admin session secret */
export function deriveTOTPSecret(): string {
  const raw = createHmac("sha256", process.env.ADMIN_SESSION_SECRET ?? "change-me")
    .update("kairokey-admin-totp-v1")
    .digest();
  // Base32 encode first 20 bytes
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let result = "";
  let buf = 0;
  let bits = 0;
  for (let i = 0; i < 20; i++) {
    buf = (buf << 8) | raw[i];
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      result += chars[(buf >> bits) & 0x1f];
    }
  }
  if (bits > 0) result += chars[(buf << (5 - bits)) & 0x1f];
  return result;
}

/** Check if 2FA has been configured (marker file exists) */
export function isTOTPConfigured(): boolean {
  try {
    const fs = require("fs") as typeof import("fs");
    const path = require("path") as typeof import("path");
    return fs.existsSync(path.join(process.cwd(), ".admin-2fa-configured"));
  } catch {
    return false;
  }
}

/** Mark 2FA as configured by creating marker file */
export function markTOTPConfigured(): void {
  try {
    const fs = require("fs") as typeof import("fs");
    const path = require("path") as typeof import("path");
    fs.writeFileSync(path.join(process.cwd(), ".admin-2fa-configured"), "true", "utf8");
  } catch {
    // ignore
  }
}
