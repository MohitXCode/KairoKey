interface ExamCertificateProps {
  name:          string;
  certDisplayId: string;
  issuedAt:      string;   // e.g. "June 29, 2026"
  finalWpm:      number;
  finalAccuracy: number;
  modules: Array<{
    index:    number;
    subtitle: string;
    wpm:      number;
    accuracy: number;
    passed:   boolean;
  }>;
}

export function ExamCertificate({
  name,
  certDisplayId,
  issuedAt,
  finalWpm,
  finalAccuracy,
  modules,
}: ExamCertificateProps) {
  return (
    <div
      id="exam-certificate"
      className="relative w-full bg-zinc-950 text-white overflow-hidden"
      style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
    >
      {/* Gold border frame */}
      <div className="absolute inset-3 border-2 border-amber-400/30 rounded-2xl pointer-events-none" />
      <div className="absolute inset-4 border border-amber-400/15 rounded-xl pointer-events-none" />

      {/* Background texture — subtle grid */}
      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 39px, rgba(251,191,36,0.8) 39px, rgba(251,191,36,0.8) 40px), repeating-linear-gradient(90deg, transparent, transparent 39px, rgba(251,191,36,0.8) 39px, rgba(251,191,36,0.8) 40px)",
        }}
      />

      <div className="relative z-10 px-12 py-14 flex flex-col items-center gap-8">

        {/* Header — institution */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-3">
            {/* Keyboard icon */}
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-amber-400">
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h12" />
            </svg>
            <span className="text-amber-400 text-sm font-sans tracking-[0.3em] uppercase font-light">
              KairoKey Institute of Typing Excellence
            </span>
          </div>
          <div className="h-px w-48 bg-gradient-to-r from-transparent via-amber-400/50 to-transparent mx-auto" />
        </div>

        {/* Certificate title */}
        <div className="text-center">
          <p className="text-xs text-amber-400/60 font-sans tracking-[0.5em] uppercase mb-2">
            This is to certify that
          </p>
          <h1 className="text-5xl font-bold text-white mb-4" style={{ letterSpacing: "-0.02em" }}>
            {name}
          </h1>
          <p className="text-zinc-300 text-sm font-sans max-w-md text-center leading-relaxed">
            has demonstrated exceptional typing mastery by successfully completing the
            <strong className="text-white"> KairoKey Path Master Examination</strong> — a rigorous,
            proctored 60-minute assessment covering all 100 chapters and 1,000 lessons
            of the structured typing curriculum.
          </p>
        </div>

        {/* Gold separator with star */}
        <div className="flex items-center gap-3 w-full max-w-md">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent to-amber-400/40" />
          <span className="text-amber-400 text-lg">✦</span>
          <div className="flex-1 h-px bg-gradient-to-l from-transparent to-amber-400/40" />
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
          <div className="text-center rounded-xl border border-amber-400/20 bg-amber-400/5 px-6 py-4">
            <p className="text-3xl font-bold font-sans text-amber-300 tabular-nums">{finalWpm}</p>
            <p className="text-xs text-zinc-400 font-sans uppercase tracking-wider mt-1">Words Per Minute</p>
          </div>
          <div className="text-center rounded-xl border border-amber-400/20 bg-amber-400/5 px-6 py-4">
            <p className="text-3xl font-bold font-sans text-amber-300 tabular-nums">{finalAccuracy}%</p>
            <p className="text-xs text-zinc-400 font-sans uppercase tracking-wider mt-1">Accuracy</p>
          </div>
        </div>

        {/* Module scores */}
        <div className="w-full max-w-md">
          <p className="text-xs text-zinc-500 font-sans uppercase tracking-widest text-center mb-3">
            Module Results
          </p>
          <div className="grid grid-cols-2 gap-2">
            {modules.map((m) => (
              <div key={m.index} className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2">
                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${m.passed ? "bg-green-400" : "bg-red-400"}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-zinc-300 truncate font-sans">{m.subtitle}</p>
                  <p className="text-[10px] text-zinc-500 font-sans font-mono">
                    {m.wpm} WPM · {m.accuracy}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Separator */}
        <div className="flex items-center gap-3 w-full max-w-md">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent to-amber-400/40" />
          <span className="text-amber-400 text-lg">✦</span>
          <div className="flex-1 h-px bg-gradient-to-l from-transparent to-amber-400/40" />
        </div>

        {/* Footer — date, cert ID, designation */}
        <div className="w-full max-w-md flex items-end justify-between">
          <div className="text-center">
            <p className="text-sm text-white font-semibold font-sans">{issuedAt}</p>
            <div className="h-px w-32 bg-amber-400/30 mt-2 mb-1" />
            <p className="text-[10px] text-zinc-500 font-sans uppercase tracking-wider">Issue Date</p>
          </div>
          <div className="text-center">
            {/* Path Master seal */}
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full border-2 border-amber-400/40 bg-amber-400/5 mx-auto">
              <div className="text-center">
                <div className="text-amber-400 text-[10px] font-bold font-sans uppercase tracking-tight leading-none">PATH</div>
                <div className="text-amber-400 text-[8px] font-sans uppercase tracking-tight leading-none">MASTER</div>
              </div>
            </div>
          </div>
          <div className="text-center">
            <p className="text-sm text-white font-semibold font-sans">mohitxcode</p>
            <div className="h-px w-32 bg-amber-400/30 mt-2 mb-1" />
            <p className="text-[10px] text-zinc-500 font-sans uppercase tracking-wider">Creator, KairoKey</p>
          </div>
        </div>

        {/* Certificate ID */}
        <div className="text-center">
          <p className="text-[10px] text-zinc-600 font-mono uppercase tracking-widest mb-1">
            Certificate ID
          </p>
          <p className="text-xs font-mono text-zinc-400 border border-zinc-800 rounded px-3 py-1 bg-zinc-900/50">
            {certDisplayId}
          </p>
          <p className="text-[10px] text-zinc-600 font-sans mt-2">
            Verify at kairokey.space/exam/certificate/{certDisplayId}
          </p>
        </div>

      </div>
    </div>
  );
}
