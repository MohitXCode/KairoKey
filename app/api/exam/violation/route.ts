import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { MAX_WARNINGS } from "@/lib/exam/modules";

const schema = z.object({
  attemptId:    z.string().uuid(),
  type:         z.enum(["fullscreen_exit","tab_switch","window_blur","paste_attempt","devtools_detected"]),
  moduleIndex:  z.number().int().min(0).max(3),
  timestamp:    z.string(),
});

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

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { attemptId, type, moduleIndex, timestamp } = parsed.data;

  // Verify attempt ownership
  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select("user_id, status, warnings, violation_log")
    .eq("id", attemptId)
    .single();

  if (!attempt || attempt.user_id !== user.id) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }
  if (attempt.status !== "in_progress") {
    return NextResponse.json({ error: "Attempt not active" }, { status: 409 });
  }

  const newWarnings = (attempt.warnings ?? 0) + 1;
  const violationLog = [
    ...(attempt.violation_log as object[] ?? []),
    { type, module_index: moduleIndex, timestamp },
  ];

  const forfeited = newWarnings >= MAX_WARNINGS;
  const updatePayload: Record<string, unknown> = {
    warnings:      newWarnings,
    violation_log: violationLog,
  };
  if (forfeited) {
    updatePayload.status       = "forfeited";
    updatePayload.completed_at = new Date().toISOString();
  }

  await supabase
    .from("exam_attempts")
    .update(updatePayload)
    .eq("id", attemptId);

  return NextResponse.json({
    warnings:  newWarnings,
    forfeited,
    remaining: Math.max(0, MAX_WARNINGS - newWarnings),
  });
}
