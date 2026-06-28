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

  // ── Retroactive unlock backfill ───────────────────────────────────────
  // Re-evaluate unlocked_chapters from chapter_attempts so that changes to
  // CONSECUTIVE_PASSES_REQUIRED are applied without requiring a re-attempt.
  type AttemptRecord = { difficulty: string; cleared: boolean };
  const attempts = (progress.chapter_attempts ?? {}) as Record<string, AttemptRecord[]>;
  let unlocked: number[] = progress.unlocked_chapters ?? [1];
  let changed = false;

  for (const [chKey, recs] of Object.entries(attempts)) {
    const ch = parseInt(chKey, 10);
    if (isNaN(ch) || ch >= 100) continue;
    // If any medium or hard attempt is cleared, next chapter should be unlocked
    const hasCleared = recs.some(r => (r.difficulty === "medium" || r.difficulty === "hard" || r.difficulty === "boss") && r.cleared);
    if (hasCleared && !unlocked.includes(ch + 1)) {
      unlocked = Array.from(new Set([...unlocked, ch + 1]));
      changed = true;
    }
  }

  if (changed) {
    const newCurrent = Math.max(progress.current_chapter ?? 1, Math.max(...unlocked));
    await supabase
      .from("curriculum_progress")
      .update({ unlocked_chapters: unlocked, current_chapter: Math.min(newCurrent, 100) })
      .eq("user_id", user.id);
    progress = { ...progress, unlocked_chapters: unlocked, current_chapter: Math.min(newCurrent, 100) };
  }

  // ── Sub-chapter unlock seed ───────────────────────────────────────────────
  // Ensure sub 1 is always accessible for every unlocked chapter.
  // This handles users who had chapters unlocked before sub-chapters were introduced.
  type SubUnlockedMap = Record<string, number[]>;
  const unlockedSubs: SubUnlockedMap = (progress.unlocked_subs ?? {}) as SubUnlockedMap;
  const currentUnlocked: number[] = progress.unlocked_chapters ?? [1];
  let subChanged = false;

  for (const ch of currentUnlocked) {
    const key = String(ch);
    if (!unlockedSubs[key] || unlockedSubs[key].length === 0) {
      unlockedSubs[key] = [1];
      subChanged = true;
    }
  }

  if (subChanged) {
    await supabase
      .from("curriculum_progress")
      .update({ unlocked_subs: unlockedSubs })
      .eq("user_id", user.id);
    progress = { ...progress, unlocked_subs: unlockedSubs };
  }

  return NextResponse.json({ progress });
}
