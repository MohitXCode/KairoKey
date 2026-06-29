"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  Trophy, Users, Zap, Loader2, ArrowRight,
  CheckCircle2, Crown, Copy, Check, Timer,
  Pause, Play, StopCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import type { RealtimeChannel } from "@supabase/supabase-js";

// ── Types ─────────────────────────────────────────────────────
interface Participant {
  id:              string;
  user_id:         string;
  display_name:    string;
  progress:        number;
  wpm:             number;
  accuracy:        number;
  finished:        boolean;
  finish_position: number | null;
}

type RoomStatus = "waiting" | "countdown" | "active" | "paused" | "finished";

interface Room {
  id:             string;
  passage:        string;
  status:         RoomStatus;
  host_id:        string | null;
  max_players:    number;
  started_at:     string | null;
  timer_seconds:  number | null;
  paused_at:      string | null;
  pause_total_ms: number;
  topic:          string | null;
}

// ── Progress bar ──────────────────────────────────────────────
const RACER_COLORS = [
  "bg-blue-500", "bg-violet-500", "bg-rose-500", "bg-amber-500",
];

function PlayerBar({
  p,
  passageLen,
  isMe,
  index,
}: {
  p:          Participant;
  passageLen: number;
  isMe:       boolean;
  index:      number;
}) {
  const pct   = passageLen > 0 ? Math.min(100, (p.progress / passageLen) * 100) : 0;
  const color = isMe ? "bg-foreground" : RACER_COLORS[index % RACER_COLORS.length];

  const posLabel = p.finish_position === 1 ? "🥇"
    : p.finish_position === 2 ? "🥈"
    : p.finish_position === 3 ? "🥉"
    : p.finish_position        ? `#${p.finish_position}`
    : null;

  return (
    <div className={cn(
      "border rounded p-3 flex flex-col gap-2 transition-all duration-200",
      isMe ? "border-foreground/40 bg-card" : "border-border bg-card/40",
      p.finished && "border-emerald-500/30"
    )}>
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 min-w-0">
          {posLabel && <span className="shrink-0">{posLabel}</span>}
          {!posLabel && isMe && <Crown size={11} className="text-muted-foreground shrink-0" />}
          <span className={cn(
            "truncate",
            isMe ? "font-semibold text-foreground" : "text-muted-foreground"
          )}>
            {p.display_name}{isMe && " (you)"}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono shrink-0">
          {p.finished ? (
            <span className="text-emerald-400 flex items-center gap-1">
              <CheckCircle2 size={11} /> {Math.round(p.wpm)} WPM
            </span>
          ) : (
            <span className="text-muted-foreground">{Math.round(p.wpm || 0)} wpm · {Math.round(pct)}%</span>
          )}
        </div>
      </div>
      {/* Race track */}
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-500", p.finished ? "bg-emerald-500" : color)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ── Race timer display ────────────────────────────────────────
function RaceTimer({ timerMs }: { timerMs: number }) {
  const totalSec = Math.ceil(timerMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const display = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  const urgency =
    timerMs <= 10_000 ? "text-red-400 animate-pulse" :
    timerMs <= 30_000 ? "text-yellow-400" :
    "text-emerald-400";

  return (
    <div className={cn(
      "flex items-center gap-1.5 font-mono font-bold text-lg tabular-nums",
      urgency
    )}>
      <Timer size={15} />
      {display}
    </div>
  );
}

// ── Pause overlay ─────────────────────────────────────────────
function PauseOverlay({ pauseTimeLeftMs, isHost, onResume, resuming }: {
  pauseTimeLeftMs: number;
  isHost:          boolean;
  onResume:        () => void;
  resuming:        boolean;
}) {
  const mins = Math.floor(pauseTimeLeftMs / 60000);
  const secs = Math.floor((pauseTimeLeftMs % 60000) / 1000);

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background/95 backdrop-blur-sm z-20 rounded-lg">
      <div className="flex flex-col items-center gap-4 select-none px-6 text-center">
        <Pause size={40} className="text-yellow-400" />
        <div>
          <p className="font-semibold text-lg">Race Paused</p>
          <p className="text-muted-foreground text-sm mt-1">
            {isHost ? "Click Resume to continue the race" : "Waiting for the host to resume…"}
          </p>
        </div>
        <div className="text-xs text-muted-foreground font-mono">
          Auto-ends in{" "}
          <span className={cn("font-bold", pauseTimeLeftMs < 60000 ? "text-red-400" : "text-yellow-400")}>
            {mins}:{String(secs).padStart(2, "0")}
          </span>
        </div>
        {isHost && (
          <Button onClick={onResume} disabled={resuming} className="gap-2">
            {resuming ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
            Resume Race
          </Button>
        )}
      </div>
    </div>
  );
}

// ── Countdown overlay ─────────────────────────────────────────
function CountdownOverlay({ count }: { count: number }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background/95 backdrop-blur-sm z-20 rounded-lg">
      <div className="flex flex-col items-center gap-3 select-none">
        <span
          key={count}
          className={cn(
            "font-mono font-bold leading-none animate-in zoom-in-50 duration-300",
            count === 0 ? "text-emerald-400 text-7xl" : "text-foreground text-8xl"
          )}
        >
          {count === 0 ? "GO!" : count}
        </span>
        <p className="text-muted-foreground text-xs font-mono">
          {count > 0 ? "Get ready…" : "Start typing!"}
        </p>
      </div>
    </div>
  );
}

// ── Typing board ──────────────────────────────────────────────
function RaceTyping({
  passage,
  onProgress,
  onFinish,
  active,
}: {
  passage:    string;
  onProgress: (pos: number, wpm: number, accuracy: number) => void;
  onFinish:   (wpm: number, accuracy: number) => void;
  active:     boolean;
}) {
  const [typed,    setTyped]    = useState("");
  const [start,    setStart]    = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const textareaRef             = useRef<HTMLTextAreaElement>(null);
  const lastReportRef           = useRef(0);

  // Focus when active
  useEffect(() => {
    if (active && !finished) textareaRef.current?.focus();
  }, [active, finished]);

  const calcStats = useCallback((typedStr: string, startMs: number) => {
    const elapsedMin = (performance.now() - startMs) / 60000;
    const correct    = [...typedStr].filter((c, i) => c === passage[i]).length;
    const wpm        = elapsedMin > 0 ? Math.round(correct / 5 / elapsedMin) : 0;
    const accuracy   = typedStr.length > 0 ? Math.round((correct / typedStr.length) * 100) : 100;
    return { correct, wpm, accuracy };
  }, [passage]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!active || finished) return;
    e.preventDefault();

    const k = e.key;
    if (k === "Backspace") {
      setTyped((p) => p.slice(0, -1));
      return;
    }
    if (k.length !== 1) return;

    const now      = performance.now();
    const startMs  = start ?? now;
    if (!start) setStart(now);

    const newTyped = typed + k;
    setTyped(newTyped);

    const { correct, wpm, accuracy } = calcStats(newTyped, startMs);

    // Report progress every 5 correct chars
    if (correct >= lastReportRef.current + 5) {
      lastReportRef.current = correct;
      onProgress(correct, wpm, accuracy);
    }

    // Check finish — all passage chars typed correctly
    if (newTyped.length >= passage.length) {
      const totalCorrect = [...newTyped].filter((c, i) => c === passage[i]).length;
      if (totalCorrect === passage.length) {
        setFinished(true);
        onProgress(passage.length, wpm, accuracy);
        onFinish(wpm, accuracy);
      }
    }
  }, [typed, passage, active, finished, start, calcStats, onProgress, onFinish]);

  const chars = passage.split("").map((char, i) => {
    const t   = typed[i];
    let cls   = "text-muted-foreground";
    if (t !== undefined) cls = t === char ? "text-foreground" : "text-red-400 underline decoration-red-400";
    if (i === typed.length && !finished && active) cls += " border-b-2 border-foreground animate-pulse";
    return <span key={i} className={cls}>{char}</span>;
  });

  return (
    <div className="flex flex-col gap-3">
      <div
        className={cn(
          "font-mono text-sm md:text-base leading-loose p-4 bg-background border rounded-lg",
          "whitespace-pre-wrap break-words select-none cursor-text relative",
          !active && "opacity-50 cursor-not-allowed"
        )}
        style={{ minHeight: 120 }}
        onClick={() => active && !finished && textareaRef.current?.focus()}
      >
        {chars}
        {finished && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 rounded-lg">
            <span className="text-emerald-400 font-mono font-bold flex items-center gap-2 text-base">
              <CheckCircle2 size={18} /> Finished — great race!
            </span>
          </div>
        )}
      </div>
      <textarea
        ref={textareaRef}
        className="opacity-0 absolute -z-10 w-0 h-0"
        value={typed}
        onKeyDown={handleKeyDown}
        onChange={() => {}}
        disabled={!active || finished}
        autoFocus={active}
        aria-hidden
      />
      {!finished && (
        <p className="text-[11px] text-muted-foreground font-mono text-center">
          {active
            ? `${typed.length} / ${passage.length} chars — click the text area if focus is lost`
            : "Waiting for race to start…"}
        </p>
      )}
    </div>
  );
}

// ── Results screen ────────────────────────────────────────────
function ResultsPanel({
  participants,
  myUserId,
  onNewRace,
  isHost,
  isTimed,
}: {
  participants: Participant[];
  myUserId:     string;
  onNewRace:    () => void;
  isHost:       boolean;
  isTimed:      boolean;
}) {
  // Timed races: rank by WPM descending (progress = how much typed, WPM = speed)
  // Passage races: rank by finish_position ascending
  const sorted = isTimed
    ? [...participants].sort((a, b) => b.wpm - a.wpm)
    : [...participants].sort((a, b) => (a.finish_position ?? 999) - (b.finish_position ?? 999));

  const myResult = participants.find((p) => p.user_id === myUserId);
  const myRank   = sorted.findIndex((p) => p.user_id === myUserId) + 1;

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center py-2">
        <div className="text-4xl mb-2">🏁</div>
        <h2 className="font-semibold text-xl">Race Complete!</h2>
        {myResult && (
          <p className="text-muted-foreground text-sm mt-1 font-mono">
            You finished&nbsp;
            <span className="text-foreground font-bold">
              {isTimed
                ? myRank === 1 ? "🥇 1st" : myRank === 2 ? "🥈 2nd" : myRank === 3 ? "🥉 3rd" : `#${myRank}`
                : myResult.finish_position === 1 ? "🥇 1st"
                  : myResult.finish_position === 2 ? "🥈 2nd"
                  : myResult.finish_position === 3 ? "🥉 3rd"
                  : `#${myResult.finish_position}`}
            </span>
            &nbsp;·&nbsp;{Math.round(myResult.wpm)} WPM
            &nbsp;·&nbsp;{Math.round(myResult.accuracy)}% accuracy
          </p>
        )}
      </div>

      <div className="border border-border rounded-lg overflow-hidden">
        <div className="grid grid-cols-[40px_1fr_80px_80px] bg-muted/50 px-4 py-2 text-[11px] font-mono text-muted-foreground border-b border-border">
          <span>#</span>
          <span>Player</span>
          <span className="text-right">WPM</span>
          <span className="text-right">Acc</span>
        </div>
        {sorted.map((p) => (
          <div
            key={p.id}
            className={cn(
              "grid grid-cols-[40px_1fr_80px_80px] px-4 py-3 items-center",
              "border-b border-border/50 last:border-0 transition-colors",
              p.user_id === myUserId && "bg-accent/20"
            )}
          >
            <span className="font-mono text-sm">
              {/* For timed races use sorted index; for passage use finish_position */}
              {(() => {
                const rank = isTimed
                  ? sorted.findIndex((x) => x.id === p.id) + 1
                  : p.finish_position;
                return rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank ?? "—"}`;
              })()}
            </span>
            <span className="text-sm font-medium truncate">
              {p.display_name}{p.user_id === myUserId && " (you)"}
            </span>
            <span className="text-right font-mono text-sm">{Math.round(p.wpm)}</span>
            <span className="text-right font-mono text-sm text-muted-foreground">
              {Math.round(p.accuracy)}%
            </span>
          </div>
        ))}
      </div>

      {isHost && (
        <div className="flex justify-center">
          <Button onClick={onNewRace} className="gap-2">
            <ArrowRight size={14} /> New Race
          </Button>
        </div>
      )}
    </div>
  );
}

// ── Main Race Room ─────────────────────────────────────────────
export function RaceRoom({
  roomId,
  currentUserId,
}: {
  roomId:        string;
  currentUserId: string;
}) {
  const router      = useRouter();
  const supabase    = useRef(createClient());
  const channelRef  = useRef<RealtimeChannel | null>(null);

  const [room,         setRoom]         = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [countdown,    setCountdown]    = useState<number | null>(null);
  const [raceActive,   setRaceActive]   = useState(false);
  const [timeLeftMs,   setTimeLeftMs]   = useState<number | null>(null);
  const [pauseLeftMs,  setPauseLeftMs]  = useState<number | null>(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState("");
  const [starting,     setStarting]     = useState(false);
  const [pausing,      setPausing]      = useState(false);
  const [resuming,     setResuming]     = useState(false);
  const [ending,       setEnding]       = useState(false);
  const [pageUrl,      setPageUrl]      = useState("");
  const [copied,       setCopied]       = useState(false);
  const [expired,      setExpired]      = useState(false);
  const countdownRunning               = useRef(false);
  const timerEndedRef                  = useRef(false);

  const EXPIRY_MS    = 5 * 60 * 1000;
  const MAX_PAUSE_MS = 10 * 60 * 1000;

  const isHost     = room?.host_id === currentUserId;
  const isTimed    = !!(room?.timer_seconds);
  const isPaused   = room?.status === "paused";
  const isFinished = room?.status === "finished"
    || (participants.length > 0 && participants.every((p) => p.finished))
    || (isTimed && timeLeftMs !== null && timeLeftMs <= 0);

  // Capture URL client-side only (no SSR)
  useEffect(() => { setPageUrl(window.location.href); }, []);

  // ── Load initial state ────────────────────────────────────
  useEffect(() => {
    (async () => {
      const sb = supabase.current;
      const [{ data: roomData }, { data: pData }] = await Promise.all([
        sb.from("race_rooms").select("*").eq("id", roomId).single(),
        sb.from("race_participants").select("*").eq("room_id", roomId),
      ]);

      if (!roomData) { setError("Room not found or expired."); setLoading(false); return; }

      // Check if waiting room has been open longer than 5 minutes with no second player
      const participantCount = (pData ?? []).length;
      const ageMs = Date.now() - new Date(roomData.created_at).getTime();
      if (roomData.status === "waiting" && participantCount <= 1 && ageMs > EXPIRY_MS) {
        setExpired(true);
        setLoading(false);
        return;
      }

      setRoom(roomData as Room);
      setParticipants((pData ?? []) as Participant[]);
      if (roomData.status === "active")   setRaceActive(true);
      setLoading(false);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // ── Client-side race timer (timed mode, pause-aware) ─────
  useEffect(() => {
    if (!raceActive || !room?.timer_seconds || !room?.started_at) return;
    timerEndedRef.current = false;

    const tick = () => {
      // Subtract accumulated pause time so pauses don't consume the race clock
      const pauseMs   = room.pause_total_ms ?? 0;
      const elapsed   = Date.now() - new Date(room.started_at!).getTime() - pauseMs;
      const remaining = Math.max(0, room.timer_seconds! * 1000 - elapsed);
      setTimeLeftMs(remaining);

      if (remaining === 0 && !timerEndedRef.current) {
        timerEndedRef.current = true;
        fetch("/api/race/end", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roomId }),
        }).catch(() => {});
      }
    };

    tick();
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raceActive, room?.timer_seconds, room?.started_at, room?.pause_total_ms]);

  // ── Pause auto-end (10-min limit) ────────────────────────
  useEffect(() => {
    if (!isPaused || !room?.paused_at) { setPauseLeftMs(null); return; }
    const pauseStart = new Date(room.paused_at).getTime();
    const tick = () => {
      const elapsed   = Date.now() - pauseStart;
      const remaining = Math.max(0, MAX_PAUSE_MS - elapsed);
      setPauseLeftMs(remaining);
      if (remaining === 0) {
        fetch("/api/race/end", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roomId }),
        }).catch(() => {});
      }
    };
    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused, room?.paused_at]);

  // ── Countdown runner (shared logic for all players) ────────
  const runCountdown = useCallback(async () => {
    if (countdownRunning.current) return;
    countdownRunning.current = true;
    for (const n of [3, 2, 1, 0]) {
      setCountdown(n);
      await new Promise((r) => setTimeout(r, n === 0 ? 700 : 1000));
    }
    setCountdown(null);
    setRaceActive(true);
    countdownRunning.current = false;
  }, []);

  // ── Realtime subscription ─────────────────────────────────
  useEffect(() => {
    if (loading) return;
    const sb = supabase.current;

    const channel = sb
      .channel(`race:${roomId}`)
      .on("postgres_changes",
        { event: "*", schema: "public", table: "race_rooms", filter: `id=eq.${roomId}` },
        (payload) => {
          const updated = payload.new as Room;
          setRoom(updated);
          if (updated.status === "countdown") runCountdown();
          if (updated.status === "active")  { setRaceActive(true); setCountdown(null); }
          if (updated.status === "paused")  { setRaceActive(false); }
          if (updated.status === "finished"){ setRaceActive(false); }
        }
      )
      .on("postgres_changes",
        { event: "*", schema: "public", table: "race_participants", filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setParticipants((prev) => {
              const p = payload.new as Participant;
              return [...prev.filter((x) => x.user_id !== p.user_id), p];
            });
          } else if (payload.eventType === "UPDATE") {
            setParticipants((prev) => prev.map(
              (x) => x.user_id === (payload.new as Participant).user_id ? payload.new as Participant : x
            ));
          } else if (payload.eventType === "DELETE") {
            setParticipants((prev) => prev.filter((x) => x.id !== (payload.old as Participant).id));
          }
        }
      )
      .subscribe();

    channelRef.current = channel;
    return () => { sb.removeChannel(channel); };
  }, [roomId, loading, runCountdown]);

  // ── Start race ────────────────────────────────────────────
  const handleStart = async () => {
    if (starting) return;
    setStarting(true);
    try {
      const res = await fetch("/api/race/start", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId }),
      });
      if (!res.ok) console.error("[handleStart]", (await res.json() as {error?:string}).error);
    } catch (e) { console.error("[handleStart] fetch error:", e); }
    finally { setStarting(false); }
  };

  // ── Pause race (host only) ────────────────────────────────
  const handlePause = async () => {
    if (pausing) return;
    setPausing(true);
    await fetch("/api/race/pause", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId }),
    }).catch(() => {});
    setPausing(false);
  };

  // ── Resume race (host only) ───────────────────────────────
  const handleResume = async () => {
    if (resuming) return;
    setResuming(true);
    await fetch("/api/race/resume", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId }),
    }).catch(() => {});
    setResuming(false);
  };

  // ── Force-end race (host only) ────────────────────────────
  const handleForceEnd = async () => {
    if (ending) return;
    setEnding(true);
    await fetch("/api/race/end", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, force: true }),
    }).catch(() => {});
    setEnding(false);
  };

  // ── Progress callbacks ────────────────────────────────────
  const handleProgress = useCallback((pos: number, wpm: number, accuracy: number) => {
    fetch("/api/race/progress", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ roomId, progress: pos, wpm, accuracy }),
    }).catch(() => {});
  }, [roomId]);

  const handleFinish = useCallback((wpm: number, accuracy: number) => {
    fetch("/api/race/progress", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ roomId, progress: room?.passage.length ?? 0, wpm, accuracy, finished: true }),
    }).catch(() => {});
  }, [roomId, room?.passage.length]);

  // ── New race ──────────────────────────────────────────────
  const handleNewRace = async () => {
    const res = await fetch("/api/race/create", { method: "POST" });
    const data = await res.json() as { roomId?: string };
    if (data.roomId) router.push(`/race/${data.roomId}`);
  };

  // ── Copy share link ───────────────────────────────────────
  const copyLink = async () => {
    await navigator.clipboard.writeText(pageUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // ── Render ────────────────────────────────────────────────
  if (loading) return (
    <div className="flex justify-center py-24">
      <Loader2 size={24} className="animate-spin text-muted-foreground" />
    </div>
  );

  // Room expired — nobody joined within 5 minutes
  if (expired) return (
    <div className="text-center py-16 flex flex-col items-center gap-4">
      <div className="text-5xl select-none">⏳</div>
      <div>
        <p className="font-semibold text-lg">Race link expired</p>
        <p className="text-muted-foreground text-sm mt-1">
          Nobody joined within 5 minutes. Create a new race to try again.
        </p>
      </div>
      <Button onClick={() => router.push("/race")} className="gap-2 mt-2">
        <ArrowRight size={14} />
        Create a new race
      </Button>
    </div>
  );

  if (error) return (
    <div className="text-center py-16">
      <p className="text-muted-foreground">{error}</p>
      <Button variant="outline" size="sm" className="mt-4" onClick={() => router.push("/race")}>
        Back to lobby
      </Button>
    </div>
  );

  if (!room) return null;

  const myParticipant = participants.find((p) => p.user_id === currentUserId);
  const passageLen    = room.passage.length;
  const sortedByProgress = [...participants].sort((a, b) => b.progress - a.progress);

  return (
    <div className="flex flex-col gap-6">

      {/* Top bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Zap size={16} className="text-yellow-400" />
          <span className="font-mono text-xs text-muted-foreground">Room #{roomId}</span>
          <span className={cn(
            "text-[10px] font-mono px-2 py-0.5 rounded border",
            room.status === "waiting"   && "border-blue-500/40 text-blue-400",
            room.status === "countdown" && "border-yellow-500/40 text-yellow-400 animate-pulse",
            room.status === "active"    && "border-emerald-500/40 text-emerald-400",
            room.status === "paused"    && "border-yellow-500/40 text-yellow-400",
            room.status === "finished"  && "border-muted-foreground/40 text-muted-foreground",
          )}>
            {room.status}
          </span>
          {/* Timer badge */}
          {isTimed && room.timer_seconds && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-yellow-500/30 text-yellow-400 flex items-center gap-1">
              <Timer size={9} />
              {Math.floor(room.timer_seconds / 60)}m
            </span>
          )}
          {/* Topic badge */}
          {room.topic && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-violet-500/30 text-violet-400 max-w-[120px] truncate">
              {room.topic}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
          {/* Live race timer */}
          {(raceActive || isPaused) && isTimed && timeLeftMs !== null && (
            <RaceTimer timerMs={timeLeftMs} />
          )}
          {/* Host controls: Pause / Resume / End */}
          {isHost && (room.status === "active" || room.status === "paused") && (
            <div className="flex items-center gap-1.5">
              {room.status === "active" ? (
                <button
                  onClick={handlePause}
                  disabled={pausing}
                  title="Pause race"
                  className="flex items-center gap-1 text-[11px] font-mono px-2 py-1 rounded border border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10 transition-colors disabled:opacity-50"
                >
                  {pausing ? <Loader2 size={11} className="animate-spin" /> : <Pause size={11} />}
                  Pause
                </button>
              ) : (
                <button
                  onClick={handleResume}
                  disabled={resuming}
                  title="Resume race"
                  className="flex items-center gap-1 text-[11px] font-mono px-2 py-1 rounded border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 transition-colors disabled:opacity-50"
                >
                  {resuming ? <Loader2 size={11} className="animate-spin" /> : <Play size={11} />}
                  Resume
                </button>
              )}
              <button
                onClick={handleForceEnd}
                disabled={ending}
                title="End race now"
                className="flex items-center gap-1 text-[11px] font-mono px-2 py-1 rounded border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
              >
                {ending ? <Loader2 size={11} className="animate-spin" /> : <StopCircle size={11} />}
                End
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Users size={12} />
            <span>{participants.length}/{room.max_players}</span>
            {isHost && <span className="text-[10px] border border-yellow-500/40 text-yellow-400 px-1.5 rounded">host</span>}
          </div>
        </div>
      </div>

      {/* Results */}
      {isFinished ? (
        <ResultsPanel
          participants={participants}
          myUserId={currentUserId}
          onNewRace={handleNewRace}
          isHost={isHost}
          isTimed={isTimed}
        />
      ) : (
        <>
          {/* Player progress bars */}
          <div className="flex flex-col gap-2">
            {sortedByProgress.map((p, i) => (
              <PlayerBar
                key={p.id}
                p={p}
                passageLen={passageLen}
                isMe={p.user_id === currentUserId}
                index={i}
              />
            ))}
            {participants.length === 0 && (
              <p className="text-center text-muted-foreground text-sm py-4">Waiting for players…</p>
            )}
          </div>

          {/* Waiting room controls */}
          {room.status === "waiting" && (
            <div className="border border-dashed border-border rounded-lg p-5 flex flex-col items-center gap-3">
              <p className="text-sm text-muted-foreground">
                {participants.length === 1
                  ? "You're alone — invite others or race solo"
                  : `${participants.length} player${participants.length > 1 ? "s" : ""} joined`}
              </p>

              {/* Timer badge in waiting room */}
              {isTimed && room.timer_seconds && (
                <div className="flex items-center gap-1.5 text-xs text-yellow-400 border border-yellow-500/30 rounded-full px-3 py-1">
                  <Timer size={11} />
                  <span className="font-mono">{Math.floor(room.timer_seconds / 60)} min timed race</span>
                </div>
              )}

              {/* Share URL */}
              {pageUrl && (
                <button
                  onClick={copyLink}
                  className="flex items-center gap-2 text-xs font-mono text-muted-foreground/70 bg-muted px-3 py-1.5 rounded hover:text-foreground transition-colors max-w-full"
                >
                  {copied
                    ? <Check size={11} className="text-emerald-400 shrink-0" />
                    : <Copy size={11} className="shrink-0" />}
                  <span className="truncate">{pageUrl}</span>
                </button>
              )}

              {isHost ? (
                <Button onClick={handleStart} disabled={starting} className="gap-2">
                  {starting
                    ? <Loader2 size={14} className="animate-spin" />
                    : <Zap size={14} />}
                  {participants.length === 1 ? "Start Solo Race" : "Start Race"}
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground font-mono">
                  Waiting for the host to start…
                </p>
              )}
            </div>
          )}

          {/* Typing area (shown during countdown, active, and paused) */}
          {(room.status === "countdown" || room.status === "active" || room.status === "paused") && (
            <div className="relative">
              {countdown !== null && <CountdownOverlay count={countdown} />}
              {isPaused && pauseLeftMs !== null && (
                <PauseOverlay
                  pauseTimeLeftMs={pauseLeftMs}
                  isHost={isHost}
                  onResume={handleResume}
                  resuming={resuming}
                />
              )}
              <RaceTyping
                passage={room.passage}
                onProgress={handleProgress}
                onFinish={handleFinish}
                active={raceActive && !myParticipant?.finished}
              />
            </div>
          )}

          {/* Trophy / timer hint */}
          {room.status === "active" && (
            <p className="text-center text-[11px] text-muted-foreground font-mono">
              <Trophy size={10} className="inline mr-1 text-yellow-400" />
              {isTimed ? "Highest WPM when the timer ends wins" : "First to complete the passage wins"}
            </p>
          )}
        </>
      )}
    </div>
  );
}
