/**
 * lib/api-keys.ts
 *
 * Utilities for generating, hashing, and verifying KairoKey user API keys.
 *
 * Key format:  kk_live_<32 random bytes as base64url>
 * Storage:     Only SHA-256(key) is stored — plain key is shown once and forgotten.
 */

import { createHash, randomBytes } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const KEY_PREFIX = "kk_live_";
const MAX_KEYS_PER_USER = 5;

/** Generate a new API key (plain text — show to user once, never store) */
export function generateApiKey(): string {
  const random = randomBytes(32).toString("base64url");
  return `${KEY_PREFIX}${random}`;
}

/** SHA-256 hash of a key — this is what gets stored in the DB */
export function hashApiKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

/** First 16 chars of the key for display purposes */
export function getKeyPrefix(key: string): string {
  return key.slice(0, 16);
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  key_prefix: string;
  last_used_at: string | null;
  created_at: string;
  revoked_at: string | null;
}

/** List all active (non-revoked) keys for a user */
export async function listUserApiKeys(userId: string): Promise<ApiKeyRecord[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("api_keys")
    .select("id, name, key_prefix, last_used_at, created_at, revoked_at")
    .eq("user_id", userId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[api-keys] listUserApiKeys:", error.message);
    return [];
  }
  return (data ?? []) as ApiKeyRecord[];
}

/** Count active keys for a user */
export async function countUserApiKeys(userId: string): Promise<number> {
  const admin = createAdminClient();
  const { count } = await admin
    .from("api_keys")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("revoked_at", null);
  return count ?? 0;
}

/** Create a new API key. Returns the plain key (shown once) or null on error. */
export async function createApiKey(
  userId: string,
  name: string
): Promise<{ plainKey: string; record: ApiKeyRecord } | { error: string }> {
  const count = await countUserApiKeys(userId);
  if (count >= MAX_KEYS_PER_USER) {
    return { error: `Maximum ${MAX_KEYS_PER_USER} API keys allowed. Revoke one first.` };
  }

  const plainKey = generateApiKey();
  const keyHash = hashApiKey(plainKey);
  const keyPrefix = getKeyPrefix(plainKey);

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("api_keys")
    .insert({
      user_id: userId,
      name: name.trim() || "My Key",
      key_hash: keyHash,
      key_prefix: keyPrefix,
    })
    .select("id, name, key_prefix, last_used_at, created_at, revoked_at")
    .single();

  if (error || !data) {
    console.error("[api-keys] createApiKey:", error?.message);
    return { error: "Failed to create API key." };
  }

  return { plainKey, record: data as ApiKeyRecord };
}

/** Revoke a key by ID (soft delete) */
export async function revokeApiKey(userId: string, keyId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", keyId)
    .eq("user_id", userId); // Ensures user can only revoke their own keys

  if (error) {
    console.error("[api-keys] revokeApiKey:", error.message);
    return false;
  }
  return true;
}

/** Authenticate an incoming API request. Returns userId or null. */
export async function authenticateApiKey(
  authHeader: string | null
): Promise<string | null> {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const key = authHeader.slice(7).trim();
  if (!key.startsWith(KEY_PREFIX)) return null;

  const keyHash = hashApiKey(key);
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("api_keys")
    .select("user_id, revoked_at")
    .eq("key_hash", keyHash)
    .is("revoked_at", null)
    .maybeSingle();

  if (error || !data) return null;

  // Update last_used_at (fire-and-forget)
  void admin
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("key_hash", keyHash);

  return data.user_id as string;
}