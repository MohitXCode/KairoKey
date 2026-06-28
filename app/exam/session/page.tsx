import type { Metadata } from "next";
import { ExamRoom } from "@/components/exam/exam-room";

export const metadata: Metadata = {
  title: "Exam Session | KairoKey Final Exam",
  description: "Proctored final exam session — do not navigate away from this page.",
  robots: { index: false, follow: false },
};

export default function ExamSessionPage() {
  return <ExamRoom />;
}
