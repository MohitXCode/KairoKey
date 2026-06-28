import { NextRequest, NextResponse } from "next/server";
import { authenticateApiKey } from "@/lib/api-keys";
import { createAdminClient } from "@/lib/supabase/admin";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type" };

export async function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }

/** GET /api/v1/me/best — best WPM session ever */
export async function GET(req: NextRequest) {
  const userId = await authenticateApiKey(req.headers.get("Authorization"));
  if (!userId) return NextResponse.json({ error: "Invalid API key" }, { status: 401, headers: CORS });

  const admin = createAdminClient();
  const { data } = await admin
    .from("typing_sessions")
    .select("id, wpm, accuracy, mode, duration_ms, char_count, created_at")
    .eq("user_id", userId)
    .order("wpm", { ascending: false })
    .limit(1)
    .maybeSingle();

  return NextResponse.json({ best: data ?? null }, { headers: CORS });
}