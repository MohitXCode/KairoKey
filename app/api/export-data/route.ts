import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Export all user data as a downloadable JSON file.
 * Generated on-demand — never written to disk.
 * Streams directly to the client.
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Fetch all user data in parallel
  const [profileResult, sessionsResult, topicsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("typing_sessions")
      .select("id, mode, persona, wpm, accuracy, duration_ms, char_count, coach_summary, category_latency, finger_latency, language, topic, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10000),
    supabase
      .from("custom_topics")
      .select("id, topic_text, generated_corpus, source_summary, created_at")
      .eq("user_id", user.id),
  ]);

  const exportData = {
    exported_at: new Date().toISOString(),
    user: {
      id: user.id,
      email: user.email,
    },
    profile: profileResult.data ?? null,
    typing_sessions: sessionsResult.data ?? [],
    custom_topics: topicsResult.data ?? [],
    _meta: {
      format_version: "1.0",
      description: "KairoKey personal data export — all your typing sessions and profile data",
    },
  };

  const json = JSON.stringify(exportData, null, 2);
  const filename = `kairokey-export-${user.id.slice(0, 8)}-${new Date().toISOString().slice(0, 10)}.json`;

  return new NextResponse(json, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
