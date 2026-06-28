import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ExamCertificate } from "@/components/exam/exam-certificate";
import { formatExamCertId } from "@/lib/exam/certificate";
import { EXAM_MODULES } from "@/lib/exam/modules";
import type { Metadata } from "next";
import Link from "next/link";
import { Printer, Share2 } from "lucide-react";

interface Props {
  params: Promise<{ certId: string }>;
}

type ModuleRecord = {
  index: number;
  wpm: number;
  accuracy: number;
  passed: boolean;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return {
    title: "Path Master Certificate | KairoKey",
    description: "Official KairoKey Path Master Certificate — verified typing mastery across 1,000 lessons and 4 proctored exam modules.",
    openGraph: {
      title: "KairoKey Path Master Certificate",
      description: "I passed the KairoKey Final Exam and earned the Path Master Certificate.",
    },
  };
}

export default async function ExamCertificatePage({ params }: Props) {
  const { certId } = await params;

  // Public page — no auth required. Look up by certificate_id UUID.
  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select("user_id, final_wpm, final_accuracy, completed_at, attempt_number, modules")
    .eq("certificate_id", certId)
    .eq("status", "passed")
    .single();

  if (!attempt) notFound();

  // Fetch the holder's display name
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("user_id", attempt.user_id)
    .single();

  const name     = (profile as { display_name?: string } | null)?.display_name ?? "Path Master";
  const issuedAt = new Date(attempt.completed_at as string).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  const certDisplayId = formatExamCertId(certId, new Date(attempt.completed_at as string));

  const modules = ((attempt.modules ?? []) as ModuleRecord[]).map(m => ({
    index:    m.index,
    subtitle: EXAM_MODULES[m.index]?.subtitle ?? `Module ${m.index + 1}`,
    wpm:      m.wpm,
    accuracy: m.accuracy,
    passed:   m.passed,
  }));

  return (
    <>
      {/* Print-only clean header */}
      <div className="print:hidden bg-background border-b border-border px-6 py-4 flex items-center justify-between">
        <Link href="/" className="font-display font-bold tracking-tight text-sm hover:text-primary transition">
          KairoKey
        </Link>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {}}
            id="share-cert-btn"
            className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg text-sm hover:bg-accent transition-colors"
          >
            <Share2 size={14} />
            Share
          </button>
          <button
            onClick={() => {}}
            id="print-cert-btn"
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90 transition-colors"
          >
            <Printer size={14} />
            Print / Save PDF
          </button>
        </div>
      </div>

      <main className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-4 py-12 print:p-0">
        <div className="w-full max-w-2xl print:max-w-none print:shadow-none shadow-2xl shadow-black/50 rounded-2xl overflow-hidden">
          <ExamCertificate
            name={name}
            certDisplayId={certDisplayId}
            issuedAt={issuedAt}
            finalWpm={attempt.final_wpm as number}
            finalAccuracy={attempt.final_accuracy as number}
            modules={modules}
          />
        </div>

        {/* Verification strip */}
        <div className="print:hidden mt-8 text-center space-y-2">
          <p className="text-xs text-zinc-500 font-mono">
            Certificate ID: <span className="text-zinc-300">{certDisplayId}</span>
          </p>
          <p className="text-xs text-zinc-600">
            This certificate is publicly verifiable. Anyone can visit this URL to confirm its authenticity.
          </p>
          <Link href="/exam" className="text-xs text-amber-500 hover:underline">
            ← Learn about the KairoKey Final Exam
          </Link>
        </div>
      </main>

      {/* Print styles */}
      <style>{`
        @media print {
          body { background: #09090b !important; }
          .print\\:hidden { display: none !important; }
          #exam-certificate { border: none !important; }
        }
      `}</style>
    </>
  );
}
