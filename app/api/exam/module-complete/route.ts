import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { EXAM_MODULES } from "@/lib/exam/modules";
import { formatExamCertId } from "@/lib/exam/certificate";
import { randomUUID } from "crypto";

const schema = z.object({
  attemptId:    z.string().uuid(),
  moduleIndex:  z.number().int().min(0).max(3),
  wpm:          z.number().min(0).max(300),
  accuracy:     z.number().min(0).max(100),
  duration_ms:  z.number().min(0),
  passages_completed: z.number().int().min(0),
});

type ModuleRecord = {
  index: number;
  title: string;
  wpm: number;
  accuracy: number;
  passed: boolean;
  duration_ms: number;
  passages_completed: number;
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

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { attemptId, moduleIndex, wpm, accuracy, duration_ms, passages_completed } = parsed.data;
  const moduleDef = EXAM_MODULES[moduleIndex];
  if (!moduleDef) {
    return NextResponse.json({ error: "Invalid module index" }, { status: 400 });
  }

  // Verify attempt belongs to this user
  const { data: attempt, error: attemptError } = await supabase
    .from("exam_attempts")
    .select("user_id, status, modules, warnings")
    .eq("id", attemptId)
    .single();

  if (attemptError || !attempt) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }
  if (attempt.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (attempt.status !== "in_progress") {
    return NextResponse.json({ error: "Attempt is not in progress" }, { status: 409 });
  }

  // Build module result
  const modulePassed = accuracy >= moduleDef.accuracy_gate && wpm >= moduleDef.wpm_gate;
  const newModuleRecord: ModuleRecord = {
    index:       moduleIndex,
    title:       `${moduleDef.title} — ${moduleDef.subtitle}`,
    wpm,
    accuracy,
    passed:      modulePassed,
    duration_ms,
    passages_completed,
  };

  // Merge with existing modules
  const existingModules = (attempt.modules ?? []) as ModuleRecord[];
  const updatedModules = [
    ...existingModules.filter(m => m.index !== moduleIndex),
    newModuleRecord,
  ].sort((a, b) => a.index - b.index);

  // Check if all 4 modules are complete
  const allComplete = updatedModules.length === EXAM_MODULES.length;
  const allPassed   = allComplete && updatedModules.every(m => m.passed);

  let newStatus: string = "in_progress";
  let certificateId: string | null = null;

  if (allComplete) {
    if (allPassed) {
      newStatus    = "passed";
      certificateId = randomUUID();
    } else {
      newStatus = "failed";
    }
  }

  // Compute final WPM and accuracy (average of all completed modules)
  const finalWpm = allComplete
    ? Math.round(updatedModules.reduce((s, m) => s + m.wpm, 0) / updatedModules.length)
    : null;
  const finalAccuracy = allComplete
    ? Math.round(updatedModules.reduce((s, m) => s + m.accuracy, 0) / updatedModules.length)
    : null;

  // Build update payload
  const updatePayload: Record<string, unknown> = {
    modules: updatedModules,
  };
  if (allComplete) {
    updatePayload.status       = newStatus;
    updatePayload.completed_at = new Date().toISOString();
    updatePayload.final_wpm    = finalWpm;
    updatePayload.final_accuracy = finalAccuracy;
  }
  if (certificateId) {
    updatePayload.certificate_id = certificateId;
  }

  const { error: updateError } = await supabase
    .from("exam_attempts")
    .update(updatePayload)
    .eq("id", attemptId);

  if (updateError) {
    console.error("[exam/module-complete] Update error:", updateError.message);
    return NextResponse.json({ error: "Failed to save module result" }, { status: 500 });
  }

  // Build the display cert ID if passed
  let certDisplayId: string | null = null;
  if (certificateId && newStatus === "passed") {
    certDisplayId = formatExamCertId(certificateId, new Date());
  }

  return NextResponse.json({
    module_passed: modulePassed,
    all_complete:  allComplete,
    exam_passed:   allPassed,
    exam_failed:   allComplete && !allPassed,
    certificate_id:         certificateId,
    certificate_display_id: certDisplayId,
    modules:       updatedModules,
  });
}
