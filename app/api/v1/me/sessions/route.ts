import { NextRequest, NextResponse } from "next/server";
import { authenticateApiKey } from "@/lib/api-keys";
import { createAdminClient } from "@/lib/supabase/admin";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type" };

export async function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }

/** GET /api/v1/me/sessions?limit=10&page=1 */
export async function GET(req: NextRequest) {
  const userId = await authenticateApiKey(req.headers.get("Authorization"));
  if (!userId) return NextResponse.json({ error: "Invalid API key" }, { status: 401, headers: CORS });

  const url = new URL(req.url);
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 10), 50);
  const page = Math.max(Number(url.searchParams.get("page") ?? 1), 1);
  const offset = (page - 1) * limit;

  const admin = createAdminClient();
  const { data, count } = await admin
    .from("typing_sessions")
    .select("id, wpm, accuracy, mode, duration_ms, char_count, created_at", { count: "exact" })
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  return NextResponse.json({
    sessions: data ?? [],
    pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  }, { headers: CORS });
}