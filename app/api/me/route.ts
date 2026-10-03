import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * GET /api/me
 * Returns the currently authenticated user's email and display_name (or null).
 * Uses the server Supabase client which can read httpOnly session cookies.
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ email: null, displayName: null });

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("user_id", user.id)
    .single();

  return NextResponse.json({
    email: user.email ?? null,
    displayName: profile?.display_name ?? (user.user_metadata?.display_name as string) ?? "Guest Explorer",
  });
}
