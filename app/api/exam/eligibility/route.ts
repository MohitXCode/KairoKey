import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { MAX_EXAM_ATTEMPTS } from "@/lib/exam/modules";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── 1. Curriculum progress ─────────────────────────────────────────────────
  const { data: progress } = await supabase
    .from("curriculum_progress")
    .select("unlocked_chapters, current_chapter, sub_chapter_attempts, chapter_attempts, graduated_at")
    .eq("user_id", user.id)
    .single();

  // Count completed sub-chapters (cleared = true required)
  let completedSubLessons = 0;
  const subAttempts = (progress?.sub_chapter_attempts ?? {}) as Record<
    string,
    Record<string, { cleared: boolean }[]>
  >;
  for (const chapterSubs of Object.values(subAttempts)) {
    for (const subRecs of Object.values(chapterSubs)) {
      if (Array.isArray(subRecs) && subRecs.some(r => r.cleared)) {
        completedSubLessons++;
      }
    }
  }

  // Count cleared boss chapters (10 boss chapters, no sub-chapters)
  const BOSS_CHAPTERS_LIST = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  let completedBossChapters = 0;
  const chapterAttempts = (progress?.chapter_attempts ?? {}) as Record<
    string,
    { cleared: boolean }[]
  >;
  for (const bossNum of BOSS_CHAPTERS_LIST) {
    const recs = chapterAttempts[String(bossNum)] ?? [];
    if (recs.some(r => r.cleared)) completedBossChapters++;
  }

  const totalLessons       = 900 + 10; // 90 non-boss × 10 subs + 10 boss chapters
  const completedLessons   = completedSubLessons + completedBossChapters;
  const eligible           = completedLessons >= totalLessons;

  // ── 2. Exam attempts ────────────────────────────────────────────────────────
  const { data: attempts } = await supabase
    .from("exam_attempts")
    .select("id, attempt_number, status, started_at, completed_at, final_wpm, final_accuracy, certificate_id, warnings")
    .eq("user_id", user.id)
    .order("attempt_number", { ascending: true });

  const attemptsList = attempts ?? [];
  const attemptsUsed = attemptsList.length;
  const attemptsRemaining = MAX_EXAM_ATTEMPTS - attemptsUsed;

  // Active in-progress attempt
  const activeAttempt = attemptsList.find(a => a.status === "in_progress");
  const passedAttempt = attemptsList.find(a => a.status === "passed");

  // Cooldown check: attempt 2 requires 24h after attempt 1 completed
  let cooldownUntil: string | null = null;
  if (attemptsUsed >= 1 && attemptsUsed < MAX_EXAM_ATTEMPTS) {
    const lastAttempt = attemptsList[attemptsList.length - 1];
    if (lastAttempt.status !== "in_progress" && lastAttempt.completed_at) {
      // Attempt 3 has NO cooldown (mirror AWS policy)
      if (attemptsUsed < 2) {
        const cooldownEnd = new Date(lastAttempt.completed_at);
        cooldownEnd.setHours(cooldownEnd.getHours() + 24);
        if (cooldownEnd > new Date()) {
          cooldownUntil = cooldownEnd.toISOString();
        }
      }
    }
  }

  return NextResponse.json({
    eligible,
    completedLessons,
    totalLessons,
    attemptsUsed,
    attemptsRemaining,
    cooldownUntil,
    activeAttemptId: activeAttempt?.id ?? null,
    passedAttemptId: passedAttempt?.id ?? null,
    certificateId:   passedAttempt?.certificate_id ?? null,
    attempts:        attemptsList,
  });
}
