import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, XCircle, Shield, Trophy, RotateCcw } from "lucide-react";
import { EXAM_MODULES } from "@/lib/exam/modules";

interface Props {
  params: Promise<{ attemptId: string }>;
}

type ModuleRecord = {
  index: number;
  title: string;
  wpm: number;
  accuracy: number;
  passed: boolean;
  duration_ms: number;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { attemptId } = await params;
  return {
    title: `Exam Results — Attempt ${attemptId.slice(0, 8)} | KairoKey`,
    robots: { index: false },
  };
}

export default async function ExamResultPage({ params }: Props) {
  const { attemptId } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/auth/signin?next=/exam/result/${attemptId}`);

  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select("*")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .single();

  if (!attempt) notFound();

  const modules: ModuleRecord[] = (attempt.modules ?? []) as ModuleRecord[];
  const examPassed = attempt.status === "passed";
  const forfeited  = attempt.status === "forfeited";

  const attemptsLeft = 3 - attempt.attempt_number;
  const violationLog = (attempt.violation_log ?? []) as { type: string; module_index: number; timestamp: string }[];

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16 pb-24">
        <div className="container-main max-w-2xl py-12">

          {/* Header */}
          <div className="text-center mb-10">
            <div className="flex justify-center mb-4">
              {examPassed
                ? <Trophy size={48} className="text-amber-500" />
                : forfeited
                ? <Shield size={48} className="text-orange-400" />
                : <XCircle size={48} className="text-red-500" />}
            </div>
            <h1 className="text-3xl font-bold mb-2">
              {examPassed ? "Exam Passed — Path Master!" : forfeited ? "Exam Forfeited" : "Exam Failed"}
            </h1>
            <p className="text-muted-foreground text-sm">
              Attempt {attempt.attempt_number} of 3 ·{" "}
              {new Date(attempt.started_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>

          {/* Overall stats */}
          {attempt.final_wpm && (
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="rounded-2xl border border-border bg-card p-6 text-center">
                <p className="text-4xl font-bold font-mono">{attempt.final_wpm}</p>
                <p className="text-sm text-muted-foreground mt-1">Average WPM</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-6 text-center">
                <p className="text-4xl font-bold font-mono">{attempt.final_accuracy}%</p>
                <p className="text-sm text-muted-foreground mt-1">Average Accuracy</p>
              </div>
            </div>
          )}

          {/* Module breakdown */}
          <div className="mb-8">
            <h2 className="text-base font-bold mb-4 uppercase tracking-widest text-muted-foreground text-xs">
              Module Results
            </h2>
            <div className="space-y-3">
              {EXAM_MODULES.map((modDef, i) => {
                const result = modules.find(m => m.index === i);
                return (
                  <div key={i} className={`rounded-xl border p-5 flex items-center gap-4 ${
                    result?.passed ? "border-green-200 bg-green-50/50"
                    : result && !result.passed ? "border-red-200 bg-red-50/50"
                    : "border-border bg-card/50 opacity-60"
                  }`}>
                    <div className="flex-shrink-0">
                      {result?.passed
                        ? <CheckCircle2 size={20} className="text-green-500" />
                        : result
                        ? <XCircle size={20} className="text-red-500" />
                        : <Shield size={20} className="text-muted-foreground" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">{modDef.subtitle}</p>
                      <p className="text-xs text-muted-foreground">{modDef.unit_range} · Min {modDef.wpm_gate} WPM / {modDef.accuracy_gate}%</p>
                    </div>
                    {result ? (
                      <div className="text-right">
                        <p className="font-mono font-bold text-sm">{result.wpm} WPM</p>
                        <p className="text-xs text-muted-foreground font-mono">{result.accuracy}% acc</p>
                      </div>
                    ) : (
                      <span className="text-xs font-mono text-muted-foreground">not reached</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Violation log */}
          {violationLog.length > 0 && (
            <div className="mb-8 rounded-xl border border-orange-200 bg-orange-50/50 p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-600 mb-3">
                Proctoring Violations ({violationLog.length})
              </p>
              <div className="space-y-1.5">
                {violationLog.map((v, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs">
                    <span className="font-mono text-orange-500">⚠ {i + 1}</span>
                    <span className="text-orange-700 capitalize">{v.type.replace(/_/g, " ")}</span>
                    <span className="text-orange-400/60 font-mono ml-auto">
                      M{v.module_index + 1} · {new Date(v.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-3">
            {examPassed && attempt.certificate_id && (
              <Link
                href={`/exam/certificate/${attempt.certificate_id}`}
                className="w-full py-4 rounded-xl bg-amber-500 text-white font-bold text-center hover:bg-amber-600 transition-colors shadow-lg shadow-amber-500/20"
              >
                🏆 View Path Master Certificate
              </Link>
            )}
            {!examPassed && attemptsLeft > 0 && !forfeited && (
              <Link
                href="/exam"
                className="w-full py-4 rounded-xl border border-border bg-card text-foreground font-semibold text-center hover:bg-accent transition-colors flex items-center justify-center gap-2"
              >
                <RotateCcw size={16} />
                {attemptsLeft} attempt{attemptsLeft !== 1 ? "s" : ""} remaining — Return to Exam Hub
              </Link>
            )}
            {attemptsLeft === 0 && !examPassed && (
              <div className="w-full py-4 rounded-xl border border-red-200 bg-red-50 text-red-600 text-sm text-center">
                No attempts remaining. You have used all 3 exam attempts.
              </div>
            )}
            <Link href="/path" className="text-center text-sm text-muted-foreground hover:text-foreground transition">
              ← Back to The Path
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
