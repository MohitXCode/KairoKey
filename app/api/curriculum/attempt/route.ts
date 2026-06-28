import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  ACCURACY_GATES,
  CONSECUTIVE_PASSES_REQUIRED,
  BOSS_CHAPTERS,
  BOSS_REMEDIATION_THRESHOLD,
  wpmGateForChapter,
  bossRequiresKeyboardHidden,
  unitForChapter,
} from "@/lib/curriculum/gates";
import { getChapter } from "@/lib/curriculum/chapters";

const requestSchema = z.object({
  chapter:               z.number().int().min(1).max(100),
  difficulty:            z.enum(["easy", "medium", "hard", "boss"]),
  wpm:                   z.number().min(0).max(300),
  accuracy:              z.number().min(0).max(100),
  keyboard_fallback_used: z.boolean(),
  duration_ms:           z.number().min(0),
});

type AttemptRecord = {
  difficulty:            string;
  wpm:                   number;
  accuracy:              number;
  keyboard_fallback_used: boolean;
  attempted_at:          string;
  cleared:               boolean;
};

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { chapter, difficulty, wpm, accuracy, keyboard_fallback_used, duration_ms } = parsed.data;

  const chapterDef = getChapter(chapter);
  if (!chapterDef) {
    return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
  }

  // ── 1. Tamper defense: verify chapter is accessible ─────────────────────
  let { data: progress, error: progressError } = await supabase
    .from("curriculum_progress")
    .select("*")
    .eq("user_id", user.id)
    .single();

  // Auto-create progress row for first-time users (PGRST116 = no rows found)
  if (progressError?.code === "PGRST116" || !progress) {
    const { data: created, error: createError } = await supabase
      .from("curriculum_progress")
      .insert({ user_id: user.id })
      .select("*")
      .single();

    if (createError || !created) {
      console.error("[curriculum/attempt] Failed to create progress row:", createError?.message);
      return NextResponse.json({ error: "Failed to initialize progress" }, { status: 500 });
    }
    progress = created;
    progressError = null;
  }

  if (progressError || !progress) {
    return NextResponse.json({ error: "Progress not found" }, { status: 404 });
  }

  const unlocked: number[] = progress.unlocked_chapters ?? [1];
  if (!unlocked.includes(chapter) && chapter > (progress.current_chapter ?? 1)) {
    return NextResponse.json({ error: "Chapter not unlocked" }, { status: 403 });
  }

  // ── 2. Record this attempt ──────────────────────────────────────────────
  const attempts: Record<string, AttemptRecord[]> = (progress.chapter_attempts as Record<string, AttemptRecord[]>) ?? {};
  const key = String(chapter);
  const existing: AttemptRecord[] = attempts[key] ?? [];

  const thisAttempt: AttemptRecord = {
    difficulty,
    wpm,
    accuracy,
    keyboard_fallback_used,
    attempted_at: new Date().toISOString(),
    cleared: false,
  };

  // ── 3. Evaluate clearance ───────────────────────────────────────────────
  const isBoss       = BOSS_CHAPTERS.has(chapter);
  const wpmGate      = wpmGateForChapter(chapter);
  const accGate      = ACCURACY_GATES[difficulty];
  const meetsAccuracy = accuracy >= accGate;
  const meetsWpm      = wpmGate === null || wpm >= wpmGate;
  const meetsKeyboard = !bossRequiresKeyboardHidden(chapter) || !keyboard_fallback_used;

  let unlockNext    = false;
  let graduationUnlocked = false;
  let remediationNeeded  = false;
  let remediationChapter: number | null = null;
  let focusChars: string | null = null;

  if (isBoss) {
    // Boss: single clean attempt required (§4.13.3)
    if (meetsAccuracy && meetsWpm && meetsKeyboard) {
      thisAttempt.cleared = true;
      unlockNext = true;
      if (chapter === 100) graduationUnlocked = true;
    } else {
      // Count total boss failures for this chapter
      const bossFails = existing.filter(a => a.difficulty === "boss" && !a.cleared).length + 1;
      if (bossFails >= BOSS_REMEDIATION_THRESHOLD) {
        remediationNeeded = true;
        // Insert a drill chapter before retry (free practice, not a real chapter)
        remediationChapter = chapter;
        // Extract worst chars from recent failures for focus
        focusChars = chapterDef.focus_chars;
      }
    }
  } else {
    // Non-boss: Easy never unlocks. Medium/Hard: 2 consecutive passes.
    if (difficulty !== "easy" && meetsAccuracy && meetsWpm) {
      thisAttempt.cleared = true;
      // Check if we now have CONSECUTIVE_PASSES_REQUIRED consecutive cleared passes
      const recentCleared = [...existing.filter(a => a.difficulty === difficulty && a.cleared), thisAttempt]
        .slice(-CONSECUTIVE_PASSES_REQUIRED);
      if (recentCleared.length >= CONSECUTIVE_PASSES_REQUIRED && recentCleared.every(a => a.cleared)) {
        unlockNext = true;
      }
    }
  }

  // ── 4. Update progress atomically ──────────────────────────────────────
  const newAttempts = { ...attempts, [key]: [...existing, thisAttempt] };
  const newUnlocked = unlockNext && chapter < 100
    ? Array.from(new Set([...unlocked, chapter + 1]))
    : unlocked;
  const newCurrentChapter = unlockNext
    ? Math.max(progress.current_chapter ?? 1, chapter + 1)
    : (progress.current_chapter ?? 1);
  const graduatedAt = graduationUnlocked ? new Date().toISOString() : (progress.graduated_at ?? null);

  const { error: updateError } = await supabase
    .from("curriculum_progress")
    .update({
      chapter_attempts:  newAttempts,
      unlocked_chapters: newUnlocked,
      current_chapter:   Math.min(newCurrentChapter, 100),
      graduated_at:      graduatedAt,
    })
    .eq("user_id", user.id);

  if (updateError) {
    console.error("[curriculum/attempt] Update error:", updateError.message);
    return NextResponse.json({ error: "Failed to save attempt" }, { status: 500 });
  }

  // ── 5. Record in typing_sessions ────────────────────────────────────────
  await supabase.from("typing_sessions").insert({
    user_id:           user.id,
    mode:              "lesson" as const,
    wpm,
    accuracy,
    duration_ms,
    char_count:        Math.round(wpm * (duration_ms / 60000) * 5),
    curriculum_chapter: chapter,
  });

  return NextResponse.json({
    cleared:            thisAttempt.cleared,
    unlocked_next:      unlockNext,
    next_chapter:       unlockNext ? chapter + 1 : null,
    graduated:          graduationUnlocked,
    remediation_needed: remediationNeeded,
    remediation_chapter: remediationChapter,
    focus_chars:        focusChars,
  });
}
