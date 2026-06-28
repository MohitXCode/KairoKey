import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSubChapter } from "@/lib/curriculum/sub-chapters";
import { BOSS_CHAPTERS, unitForChapter } from "@/lib/curriculum/gates";

// Sub-chapter accuracy gates — lighter than full chapter gates
const SUB_ACCURACY_GATE: Record<string, number> = {
  intro:      80,
  pairs:      82,
  words:      85,
  rhythm:     85,
  speed:      82,
  accuracy:   88,
  assessment: 90,  // mini-boss — higher bar
};

const requestSchema = z.object({
  chapter:     z.number().int().min(1).max(100),
  sub:         z.number().int().min(1).max(10),
  wpm:         z.number().min(0).max(300),
  accuracy:    z.number().min(0).max(100),
  duration_ms: z.number().min(0),
});

type AttemptRecord = {
  wpm: number;
  accuracy: number;
  cleared: boolean;
  attempted_at: string;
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

  const { chapter, sub, wpm, accuracy, duration_ms } = parsed.data;

  if (BOSS_CHAPTERS.has(chapter)) {
    return NextResponse.json({ error: "Boss chapters have no sub-chapters" }, { status: 400 });
  }

  const subDef = getSubChapter(chapter, sub);
  if (!subDef) {
    return NextResponse.json({ error: "Sub-chapter not found" }, { status: 404 });
  }

  // ── Fetch or create progress row ─────────────────────────────────────────
  let { data: progress, error: progressError } = await supabase
    .from("curriculum_progress")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (progressError?.code === "PGRST116" || !progress) {
    const { data: created, error: createError } = await supabase
      .from("curriculum_progress")
      .insert({ user_id: user.id })
      .select("*")
      .single();
    if (createError || !created) {
      return NextResponse.json({ error: "Failed to initialize progress" }, { status: 500 });
    }
    progress = created;
    progressError = null;
  }

  if (progressError || !progress) {
    return NextResponse.json({ error: "Progress not found" }, { status: 404 });
  }

  // ── Evaluate clearance ────────────────────────────────────────────────────
  const gate = SUB_ACCURACY_GATE[subDef.lesson_type] ?? 85;
  const cleared = accuracy >= gate;

  // ── Build updated sub_chapter_attempts ───────────────────────────────────
  const chKey = String(chapter);
  const subKey = String(sub);

  type SubAttemptMap = Record<string, Record<string, AttemptRecord[]>>;
  const subAttempts: SubAttemptMap = (progress.sub_chapter_attempts ?? {}) as SubAttemptMap;
  const chapterAttempts = subAttempts[chKey] ?? {};
  const subHistory: AttemptRecord[] = chapterAttempts[subKey] ?? [];

  const thisAttempt: AttemptRecord = {
    wpm,
    accuracy,
    cleared,
    attempted_at: new Date().toISOString(),
  };

  const newSubAttempts: SubAttemptMap = {
    ...subAttempts,
    [chKey]: {
      ...chapterAttempts,
      [subKey]: [...subHistory, thisAttempt],
    },
  };

  // ── Unlock next sub (or advance chapter) ─────────────────────────────────
  type UnlockedSubsMap = Record<string, number[]>;
  const unlockedSubs: UnlockedSubsMap = (progress.unlocked_subs ?? {}) as UnlockedSubsMap;
  const currentSubsForChapter: number[] = unlockedSubs[chKey] ?? [1];

  let unlockNextSub: number | null = null;
  let chapterCompleted = false;

  if (cleared) {
    if (sub < 10) {
      // Unlock next sub within this chapter
      if (!currentSubsForChapter.includes(sub + 1)) {
        unlockNextSub = sub + 1;
      }
    } else {
      // Sub 10 cleared → chapter completed!
      chapterCompleted = true;
    }
  }

  const newSubsForChapter = unlockNextSub
    ? Array.from(new Set([...currentSubsForChapter, unlockNextSub]))
    : currentSubsForChapter;

  const newUnlockedSubs: UnlockedSubsMap = {
    ...unlockedSubs,
    [chKey]: newSubsForChapter,
  };

  // ── If chapter completed, unlock next chapter ─────────────────────────────
  const unlockedChapters: number[] = progress.unlocked_chapters ?? [1];
  let newUnlockedChapters = unlockedChapters;
  let newCurrentChapter = progress.current_chapter ?? 1;

  if (chapterCompleted && chapter < 100) {
    const nextChapter = chapter + 1;
    newUnlockedChapters = Array.from(new Set([...unlockedChapters, nextChapter]));
    newCurrentChapter = Math.max(newCurrentChapter, nextChapter);

    // Auto-seed sub 1 of the next chapter as unlocked
    const nextChKey = String(nextChapter);
    if (!newUnlockedSubs[nextChKey]) {
      newUnlockedSubs[nextChKey] = [1];
    }
  }

  // ── Also record in chapter_attempts for backward compat ─────────────────
  // When sub 10 is cleared, record a "cleared" entry in chapter_attempts
  type ChapterAttemptRecord = { difficulty: string; wpm: number; accuracy: number; keyboard_fallback_used: boolean; attempted_at: string; cleared: boolean };
  const chapterAttemptHistory = (progress.chapter_attempts ?? {}) as Record<string, ChapterAttemptRecord[]>;
  let newChapterAttempts = chapterAttemptHistory;

  if (chapterCompleted) {
    const existing = chapterAttemptHistory[chKey] ?? [];
    newChapterAttempts = {
      ...chapterAttemptHistory,
      [chKey]: [
        ...existing,
        {
          difficulty: "medium",
          wpm,
          accuracy,
          keyboard_fallback_used: false,
          attempted_at: new Date().toISOString(),
          cleared: true,
        },
      ],
    };
  }

  // ── Persist ───────────────────────────────────────────────────────────────
  const { error: updateError } = await supabase
    .from("curriculum_progress")
    .update({
      sub_chapter_attempts: newSubAttempts,
      unlocked_subs:        newUnlockedSubs,
      unlocked_chapters:    newUnlockedChapters,
      current_chapter:      Math.min(newCurrentChapter, 100),
      chapter_attempts:     newChapterAttempts,
    })
    .eq("user_id", user.id);

  if (updateError) {
    console.error("[sub-attempt] Update error:", updateError.message);
    return NextResponse.json({ error: "Failed to save attempt" }, { status: 500 });
  }

  // ── Record in typing_sessions ─────────────────────────────────────────────
  try {
    await supabase.from("typing_sessions").insert({
      user_id:             user.id,
      mode:                "lesson" as const,
      wpm,
      accuracy,
      duration_ms,
      char_count:          Math.round(wpm * (duration_ms / 60000) * 5),
      curriculum_chapter:  chapter,
      curriculum_sub:      sub,
    });
  } catch { /* non-critical */ }

  return NextResponse.json({
    cleared,
    accuracy_gate:   gate,
    unlock_next_sub: unlockNextSub,
    chapter_completed: chapterCompleted,
    next_chapter:    chapterCompleted && chapter < 100 ? chapter + 1 : null,
    unit:            unitForChapter(chapter),
  });
}
