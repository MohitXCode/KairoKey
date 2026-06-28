import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Fetch progress; auto-create if first visit
  let { data: progress, error } = await supabase
    .from("curriculum_progress")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (error?.code === "PGRST116") {
    // Row not found — insert default (chapter 1 unlocked)
    const { data: created, error: insertError } = await supabase
      .from("curriculum_progress")
      .insert({ user_id: user.id })
      .select("*")
      .single();

    if (insertError) {
      console.error("[curriculum/progress] Insert error:", insertError.message);
      return NextResponse.json({ error: "Failed to initialize progress" }, { status: 500 });
    }
    progress = created;
    error = null;
  }

  if (error || !progress) {
    console.error("[curriculum/progress] Fetch error:", error?.message);
    return NextResponse.json({ error: "Failed to load progress" }, { status: 500 });
  }

  return NextResponse.json({ progress });
}
