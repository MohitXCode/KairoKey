import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { MAX_EXAM_ATTEMPTS } from "@/lib/exam/modules";

/**
 * TEST BYPASS — same list as eligibility/route.ts
 * These users skip attempt limits and cooldowns for testing purposes.
 */
const TEST_BYPASS_EMAILS: string[] = [
  "kisank112@gmail.com",
];

export async function POST() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isBypass = TEST_BYPASS_EMAILS.includes(user.email ?? "");

  // Check existing attempts
  const { data: existing } = await supabase
    .from("exam_attempts")
    .select("id, attempt_number, status, completed_at")
    .eq("user_id", user.id)
    .order("attempt_number", { ascending: true });

  const attempts    = existing ?? [];
  const attemptsUsed = attempts.length;

  // Block if max attempts reached (bypass users are exempt)
  if (!isBypass && attemptsUsed >= MAX_EXAM_ATTEMPTS) {
    return NextResponse.json(
      { error: "Maximum exam attempts exhausted" },
      { status: 403 }
    );
  }

  // Block if there's an active in-progress attempt
  const activeAttempt = attempts.find(a => a.status === "in_progress");
  if (activeAttempt) {
    return NextResponse.json(
      { error: "Exam already in progress", attemptId: activeAttempt.id },
      { status: 409 }
    );
  }

  // Cooldown: attempt 1 requires 24h gap before attempt 2 (bypass users skip this)
  if (!isBypass && attemptsUsed === 1) {
    const lastCompleted = attempts[0].completed_at;
    if (lastCompleted) {
      const cooldownEnd = new Date(lastCompleted);
      cooldownEnd.setHours(cooldownEnd.getHours() + 24);
      if (cooldownEnd > new Date()) {
        return NextResponse.json(
          { error: "Cooldown active", cooldownUntil: cooldownEnd.toISOString() },
          { status: 429 }
        );
      }
    }
  }

  // Bypass users: always insert as attempt_number 1, resetting on each run
  // (uses upsert-style: delete any old completed attempts and start fresh)
  if (isBypass && attemptsUsed >= MAX_EXAM_ATTEMPTS) {
    // Delete oldest attempt to make room
    const oldest = attempts[0];
    await supabase.from("exam_attempts").delete().eq("id", oldest.id);
    const nextNum = oldest.attempt_number;
    const { data: created, error: createError } = await supabase
      .from("exam_attempts")
      .insert({ user_id: user.id, attempt_number: nextNum, status: "in_progress" })
      .select("id, attempt_number")
      .single();
    if (createError || !created) {
      return NextResponse.json({ error: "Failed to start exam" }, { status: 500 });
    }
    return NextResponse.json({ attemptId: created.id, attemptNumber: created.attempt_number, isBypass: true });
  }

  // Normal create
  const nextAttemptNumber = attemptsUsed + 1;
  const { data: created, error: createError } = await supabase
    .from("exam_attempts")
    .insert({
      user_id:        user.id,
      attempt_number: nextAttemptNumber,
      status:         "in_progress",
    })
    .select("id, attempt_number")
    .single();

  if (createError || !created) {
    console.error("[exam/start] Insert error:", createError?.message);
    return NextResponse.json({ error: "Failed to start exam" }, { status: 500 });
  }

  return NextResponse.json({
    attemptId:     created.id,
    attemptNumber: created.attempt_number,
  });
}
