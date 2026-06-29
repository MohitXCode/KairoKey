import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Lock, Trophy, Shield, Clock, AlertTriangle,
  CheckCircle2, ChevronRight, RotateCcw
} from "lucide-react";
import { EXAM_MODULES, MAX_EXAM_ATTEMPTS } from "@/lib/exam/modules";

/** TEST BYPASS — remove emails once testing is complete */
const TEST_BYPASS_EMAILS: string[] = [
  "kisank112@gmail.com",
];

export const metadata: Metadata = {
  title: "The Final Exam | KairoKey",
  description: "The KairoKey Path Master Exam — a proctored, 4-module, 60-minute typing certification exam. Complete all 1,000 lessons to unlock.",
};

interface AttemptData {
  id: string;
  attempt_number: number;
  status: string;
  started_at: string;
  completed_at: string | null;
  final_wpm: number | null;
  final_accuracy: number | null;
  certificate_id: string | null;
  warnings: number;
}

export default async function ExamHubPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/signin?next=/exam");

  // Fetch eligibility data server-side
  const { data: progress } = await supabase
    .from("curriculum_progress")
    .select("sub_chapter_attempts, chapter_attempts, current_chapter")
    .eq("user_id", user.id)
    .single();

  const subAttempts = (progress?.sub_chapter_attempts ?? {}) as Record<string, Record<string, { cleared: boolean }[]>>;
  let completedSubLessons = 0;
  for (const chapterSubs of Object.values(subAttempts)) {
    for (const subRecs of Object.values(chapterSubs)) {
      if (Array.isArray(subRecs) && subRecs.some(r => r.cleared)) completedSubLessons++;
    }
  }

  const BOSS_CHAPTERS_LIST = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  let completedBossChapters = 0;
  const chapterAttempts = (progress?.chapter_attempts ?? {}) as Record<string, { cleared: boolean }[]>;
  for (const bossNum of BOSS_CHAPTERS_LIST) {
    if ((chapterAttempts[String(bossNum)] ?? []).some(r => r.cleared)) completedBossChapters++;
  }

  const totalLessons     = 910;
  const completedLessons = completedSubLessons + completedBossChapters;
  const isBypass         = TEST_BYPASS_EMAILS.includes(user!.email ?? "");
  const eligible         = isBypass || completedLessons >= totalLessons;
  const progressPct      = Math.min(100, Math.round((completedLessons / totalLessons) * 100));

  // Exam attempts
  const { data: attemptsData } = await supabase
    .from("exam_attempts")
    .select("id, attempt_number, status, started_at, completed_at, final_wpm, final_accuracy, certificate_id, warnings")
    .eq("user_id", user.id)
    .order("attempt_number", { ascending: true });

  const attempts: AttemptData[] = (attemptsData ?? []) as AttemptData[];
  const attemptsUsed    = attempts.length;
  const attemptsLeft    = MAX_EXAM_ATTEMPTS - attemptsUsed;
  const activeAttempt   = attempts.find(a => a.status === "in_progress");
  const passedAttempt   = attempts.find(a => a.status === "passed");

  // Cooldown
  let cooldownUntil: Date | null = null;
  if (attemptsUsed === 1 && attempts[0].completed_at && attempts[0].status !== "in_progress") {
    const cd = new Date(attempts[0].completed_at);
    cd.setHours(cd.getHours() + 24);
    if (cd > new Date()) cooldownUntil = cd;
  }

  const canStart = eligible && attemptsLeft > 0 && !activeAttempt && !cooldownUntil && !passedAttempt;

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16 pb-24">
        <div className="container-main max-w-3xl py-12">

          {/* Header */}
          <div className="mb-10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-400/20 flex items-center justify-center">
                <Trophy size={20} className="text-amber-500" />
              </div>
              <span className="text-xs font-mono uppercase tracking-widest text-amber-500/80">
                Path Master Exam
              </span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight mb-3">The Final Exam</h1>
            <p className="text-muted-foreground max-w-xl">
              The ultimate test of your typing mastery. 4 proctored modules, 15 minutes each.
              Pass all modules to earn your <span className="text-foreground font-semibold">Path Master Certificate</span>.
            </p>
          </div>

          {/* Already passed */}
          {passedAttempt && (
            <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6 mb-8 flex items-center gap-4">
              <CheckCircle2 size={32} className="text-primary flex-shrink-0" />
              <div>
                <p className="font-bold text-lg">Exam Passed — Certified!</p>
                <p className="text-sm text-muted-foreground">
                  {passedAttempt.final_wpm} WPM · {passedAttempt.final_accuracy}% accuracy
                </p>
              </div>
              {passedAttempt.certificate_id && (
                <Link
                  href={`/exam/certificate/${passedAttempt.certificate_id}`}
                  className="ml-auto px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                >
                  View Certificate
                </Link>
              )}
            </div>
          )}

          {/* Eligibility gate */}
          {!eligible && (
            <div className="rounded-2xl border border-border bg-card p-8 mb-8">
              <div className="flex items-start gap-4 mb-6">
                <Lock size={24} className="text-muted-foreground flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-1">Exam Locked</p>
                  <p className="text-sm text-muted-foreground">
                    Complete all 1,000 lessons across all 100 chapters to unlock the final exam.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-mono text-muted-foreground">
                  <span>Progress toward exam unlock</span>
                  <span>{completedLessons} / {totalLessons}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary/60 transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">{progressPct}% complete</p>
              </div>
              <Link href="/path" className="mt-6 inline-flex items-center gap-2 text-sm text-primary hover:underline">
                Continue learning <ChevronRight size={14} />
              </Link>
            </div>
          )}

          {/* Attempt state / CTA */}
          {eligible && !passedAttempt && (
            <div className="rounded-2xl border border-border bg-card p-8 mb-8">
              {activeAttempt ? (
                <div className="flex items-center gap-4">
                  <AlertTriangle size={24} className="text-amber-500 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-semibold">Exam in Progress</p>
                    <p className="text-sm text-muted-foreground">You have an active exam session. Resume it to continue.</p>
                  </div>
                  <Link
                    href="/exam/session"
                    className="px-5 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors"
                  >
                    Resume Exam
                  </Link>
                </div>
              ) : cooldownUntil ? (
                <div className="flex items-center gap-4">
                  <Clock size={24} className="text-muted-foreground flex-shrink-0" />
                  <div>
                    <p className="font-semibold">Cooldown Period</p>
                    <p className="text-sm text-muted-foreground">
                      Available again after{" "}
                      <span className="font-mono text-foreground">
                        {cooldownUntil.toLocaleString()}
                      </span>
                    </p>
                  </div>
                </div>
              ) : attemptsLeft === 0 ? (
                <div className="flex items-center gap-4">
                  <AlertTriangle size={24} className="text-red-500 flex-shrink-0" />
                  <div>
                    <p className="font-semibold">No Attempts Remaining</p>
                    <p className="text-sm text-muted-foreground">You have used all 3 exam attempts.</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-lg mb-1">Ready to begin</p>
                    <p className="text-sm text-muted-foreground">
                      Attempt {attemptsUsed + 1} of {MAX_EXAM_ATTEMPTS} ·{" "}
                      {attemptsLeft} attempt{attemptsLeft !== 1 ? "s" : ""} remaining
                    </p>
                  </div>
                  <Link
                    href="/exam/briefing"
                    className="px-6 py-3 bg-amber-500 text-white rounded-xl text-sm font-bold hover:bg-amber-600 transition-colors shadow-lg shadow-amber-500/20"
                  >
                    Enter Exam Room →
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Module overview */}
          <div className="mb-8">
            <h2 className="text-lg font-bold mb-4">Exam Structure — 4 Modules × 15 min</h2>
            <div className="grid grid-cols-1 gap-3">
              {EXAM_MODULES.map((mod, i) => (
                <div key={i} className="flex items-start gap-4 p-4 rounded-xl border border-border/40 bg-card/50">
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 font-bold font-mono text-sm">
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-sm">{mod.subtitle}</p>
                      <span className="text-xs font-mono text-muted-foreground">{mod.unit_range}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{mod.description}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-mono text-foreground">{mod.wpm_gate} WPM</p>
                    <p className="text-xs font-mono text-muted-foreground">{mod.accuracy_gate}% acc</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Attempt history */}
          {attempts.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-bold mb-4">Attempt History</h2>
              <div className="space-y-2">
                {attempts.map(a => (
                  <div key={a.id} className="flex items-center gap-4 p-4 rounded-xl border border-border/40 bg-card/50">
                    <div className="flex-shrink-0">
                      {a.status === "passed"    && <CheckCircle2 size={16} className="text-primary" />}
                      {a.status === "failed"    && <RotateCcw    size={16} className="text-red-500" />}
                      {a.status === "forfeited" && <Shield       size={16} className="text-orange-400" />}
                      {a.status === "in_progress" && <Clock      size={16} className="text-amber-400" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium capitalize">
                        Attempt {a.attempt_number} — {a.status.replace("_", " ")}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {new Date(a.started_at).toLocaleDateString()}
                        {a.warnings > 0 && ` · ${a.warnings} warning${a.warnings > 1 ? "s" : ""}`}
                      </p>
                    </div>
                    {a.final_wpm && (
                      <div className="text-right">
                        <p className="text-sm font-mono">{a.final_wpm} WPM</p>
                        <p className="text-xs text-muted-foreground font-mono">{a.final_accuracy}%</p>
                      </div>
                    )}
                    {a.status === "passed" && (
                      <Link href={`/exam/result/${a.id}`} className="text-xs text-primary hover:underline">
                        Results →
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rules quick summary */}
          <div className="rounded-2xl border border-border/40 bg-muted/30 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield size={16} className="text-muted-foreground" />
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">
                Proctoring Rules
              </p>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {[
                "Fullscreen is required for the entire exam",
                "Switching tabs or windows triggers a warning",
                "Pasting text is detected and triggers a warning",
                "3 warnings = immediate forfeit (counts as an attempt)",
                "All 4 modules must be passed to earn the certificate",
                "You have 3 total attempts. Use them wisely.",
              ].map((rule, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-muted-foreground/40 font-mono text-xs mt-0.5 flex-shrink-0">{i + 1}.</span>
                  {rule}
                </li>
              ))}
            </ul>
          </div>

        </div>
      </main>
      <Footer />
    </>
  );
}
