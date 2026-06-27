import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * GET /api/me
 * Returns the currently authenticated user's email (or null).
 * Uses the server Supabase client which can read httpOnly session cookies.
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return NextResponse.json({ email: user?.email ?? null });
}
