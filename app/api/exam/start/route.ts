import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { MAX_EXAM_ATTEMPTS } from "@/lib/exam/modules";

export async function POST() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check existing attempts
  const { data: existing } = await supabase
    .from("exam_attempts")
    .select("id, attempt_number, status, completed_at")
    .eq("user_id", user.id)
    .order("attempt_number", { ascending: true });

  const attempts = existing ?? [];
  const attemptsUsed = attempts.length;

  // Block if max attempts reached
  if (attemptsUsed >= MAX_EXAM_ATTEMPTS) {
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

  // Cooldown: attempts 1 requires 24h gap before attempt 2
  if (attemptsUsed === 1) {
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
  // Attempt 3: no cooldown after attempt 2

  // Create the new attempt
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
