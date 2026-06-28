"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Trophy, Users, Zap, Loader2, ArrowRight, CheckCircle2, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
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

interface Room {
  id:         string;
  passage:    string;
  status:     "waiting" | "countdown" | "active" | "finished";
  host_id:    string | null;
  max_players: number;
}

// ── Progress bar ──────────────────────────────────────────────
function PlayerBar({
  p,
  passageLen,
  isMe,
  position,
}: {
  p: Participant;
  passageLen: number;
  isMe: boolean;
  position: number;
}) {
  const pct = passageLen > 0 ? Math.min(100, (p.progress / passageLen) * 100) : 0;
  return (
    <div className={cn(
      "border rounded p-3 flex flex-col gap-1.5 transition-all",
      isMe ? "border-foreground/40 bg-card" : "border-border bg-card/50"
    )}>
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          {p.finish_position === 1 && <Crown size={12} className="text-yellow-400" />}
          {p.finish_position === 2 && <span className="text-slate-300 font-mono">2nd</span>}
          {p.finish_position === 3 && <span className="text-amber-600 font-mono">3rd</span>}
          <span className={cn("font-medium", isMe && "text-foreground font-semibold")}>
            {p.display_name}{isMe && " (you)"}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-muted-foreground">
          {p.finished ? (
            <span className="text-emerald-400 flex items-center gap-1">
              <CheckCircle2 size={11} /> {Math.round(p.wpm)} WPM
            </span>
          ) : (
            <>
              <span>{Math.round(p.wpm)} wpm</span>
              <span>{Math.round(pct)}%</span>
            </>
          )}
        </div>
      </div>
      {/* Track */}
      <div className="h-2.5 bg-muted rounded-full overflow-hidden relative">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            p.finished
              ? "bg-emerald-500"
              : isMe
                ? "bg-foreground"
                : `bg-${position % 2 === 0 ? "blue" : "violet"}-500`
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ── Countdown overlay ─────────────────────────────────────────
function CountdownOverlay({ count }: { count: number }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background/90 backdrop-blur-sm z-10 rounded">
      <div className="flex flex-col items-center gap-3">
        <span
          key={count}
          className="font-mono font-bold text-8xl animate-in zoom-in-50 duration-200"
          style={{ color: count === 0 ? "#34d399" : "inherit" }}
        >
          {count === 0 ? "GO!" : count}
        </span>
        <p className="text-muted-foreground text-sm font-mono">Get ready to type…</p>
      </div>
    </div>
  );
}

// ── Typing area ───────────────────────────────────────────────
function RaceTyping({
  passage,
  onProgress,
  onFinish,
  disabled,
}: {
  passage: string;
  onProgress: (pos: number, wpm: number, accuracy: number) => void;
  onFinish: (wpm: number, accuracy: number) => void;
  disabled: boolean;
}) {
  const [typed,     setTyped]     = useState("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [finished,  setFinished]  = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastReportRef = useRef(0);

  useEffect(() => {
    if (!disabled) textareaRef.current?.focus();
  }, [disabled]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (disabled || finished) return;
    e.preventDefault();

    const k = e.key;
    if (k === "Backspace") {
      setTyped((prev) => prev.slice(0, -1));
      return;
    }
    if (k.length !== 1) return;

    const newTyped = typed + k;
    const now = performance.now();
    if (!startTime) setStartTime(now);

    setTyped(newTyped);

    const correctSoFar = [...newTyped].filter((c, i) => c === passage[i]).length;
    const elapsed = startTime ? (now - startTime) / 1000 / 60 : 0;
    const wpm = elapsed > 0 ? Math.round(correctSoFar / 5 / elapsed) : 0;
    const accuracy = newTyped.length > 0 ? Math.round((correctSoFar / newTyped.length) * 100) : 100;

    // Report every 5 correct chars
    if (correctSoFar >= lastReportRef.current + 5) {
      lastReportRef.current = correctSoFar;
      onProgress(correctSoFar, wpm, accuracy);
    }

    // Check finish: typed entire passage correctly
    if (newTyped.length >= passage.length) {
      const finalCorrect = [...newTyped].filter((c, i) => c === passage[i]).length;
      if (finalCorrect === passage.length) {
        setFinished(true);
        onFinish(wpm, accuracy);
      }
    }
  }, [typed, passage, disabled, finished, startTime, onProgress, onFinish]);

  const renderText = () =>
    passage.split("").map((char, i) => {
      const t = typed[i];
      let cls = "text-muted-foreground";
      if (t !== undefined) cls = t === char ? "text-foreground" : "text-red-400 underline decoration-red-400";
      if (i === typed.length && !finished) cls += " border-b-2 border-foreground animate-pulse";
      return <span key={i} className={cls}>{char}</span>;
    });

  return (
    <div className="flex flex-col gap-3">
      <div
        className={cn(
          "font-mono text-sm md:text-base leading-loose p-4 bg-background border rounded whitespace-pre-wrap break-words select-none cursor-text relative",
          disabled && "opacity-40 cursor-not-allowed"
        )}
        onClick={() => !disabled && textareaRef.current?.focus()}
      >
        {renderText()}
        {finished && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 rounded">
            <span className="text-emerald-400 font-mono font-bold text-lg flex items-center gap-2">
              <CheckCircle2 size={20} /> Finished!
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
        disabled={disabled}
        autoFocus={!disabled}
      />
      {!finished && (
        <p className="text-xs text-muted-foreground font-mono text-center">
          {typed.length} / {passage.length} · {disabled ? "Race starting…" : "Click the text if not typing"}
        </p>
      )}
    </div>
  );
}

// ── Results screen ────────────────────────────────────────────
function ResultsPanel({ participants, myUserId }: { participants: Participant[]; myUserId: string }) {
  const sorted = [...participants].sort((a, b) => (a.finish_position ?? 999) - (b.finish_position ?? 999));
  const myResult = participants.find((p) => p.user_id === myUserId);

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <div className="text-3xl mb-1">🏁</div>
        <h2 className="font-semibold text-lg">Race Complete!</h2>
        {myResult && (
          <p className="text-muted-foreground text-sm mt-1 font-mono">
            You finished {myResult.finish_position === 1 ? "🥇 1st" : myResult.finish_position === 2 ? "🥈 2nd" : myResult.finish_position === 3 ? "🥉 3rd" : `#${myResult.finish_position}`} · {Math.round(myResult.wpm)} WPM · {Math.round(myResult.accuracy)}% acc
          </p>
        )}
      </div>
      <div className="border border-border rounded overflow-hidden">
        <div className="grid grid-cols-[40px_1fr_80px_80px] bg-muted/50 px-4 py-2 text-[11px] font-mono text-muted-foreground border-b border-border">
          <span>#</span><span>Player</span><span className="text-right">WPM</span><span className="text-right">Acc</span>
        </div>
        {sorted.map((p) => (
          <div key={p.id} className={cn(
            "grid grid-cols-[40px_1fr_80px_80px] px-4 py-3 items-center border-b border-border/50 last:border-0",
            p.user_id === myUserId && "bg-accent/20"
          )}>
            <span className="font-mono text-sm text-muted-foreground">
              {p.finish_position === 1 ? "🥇" : p.finish_position === 2 ? "🥈" : p.finish_position === 3 ? "🥉" : `#${p.finish_position ?? "—"}`}
            </span>
            <span className="text-sm font-medium">{p.display_name}{p.user_id === myUserId && " (you)"}</span>
            <span className="text-right font-mono text-sm">{Math.round(p.wpm)}</span>
            <span className="text-right font-mono text-sm text-muted-foreground">{Math.round(p.accuracy)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Race Room Component ───────────────────────────────────
export function RaceRoom({
  roomId,
  currentUserId,
}: {
  roomId: string;
  currentUserId: string;
}) {
  const supabase = useRef(createClient());
  const channelRef = useRef<RealtimeChannel | null>(null);

  const [room,         setRoom]         = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [countdown,    setCountdown]    = useState<number | null>(null);
  const [raceActive,   setRaceActive]   = useState(false);
  const [raceStartMs,  setRaceStartMs]  = useState<number>(0);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState("");
  const [starting,     setStarting]     = useState(false);

  const isHost = room?.host_id === currentUserId;

  // ── Load initial state ──────────────────────────────────────
  useEffect(() => {
    (async () => {
      const [{ data: roomData }, { data: pData }] = await Promise.all([
        supabase.current.from("race_rooms").select("*").eq("id", roomId).single(),
        supabase.current.from("race_participants").select("*").eq("room_id", roomId),
      ]);

      if (!roomData) { setError("Room not found"); setLoading(false); return; }
      setRoom(roomData as Room);
      setParticipants((pData ?? []) as Participant[]);
      if (roomData.status === "active")   { setRaceActive(true); }
      if (roomData.status === "finished") { setRaceActive(false); }
      setLoading(false);
    })();
  }, [roomId]);

  // ── Subscribe to Realtime changes ───────────────────────────
  useEffect(() => {
    const channel = supabase.current
      .channel(`race:${roomId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "race_rooms", filter: `id=eq.${roomId}` },
        (payload) => {
          const updated = payload.new as Room;
          setRoom(updated);
          if (updated.status === "active")   setRaceActive(true);
          if (updated.status === "finished") setRaceActive(false);
        }
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "race_participants", filter: `room_id=eq.${roomId}` },
        (payload) => {
          const p = payload.new as Participant;
          if (payload.eventType === "INSERT") {
            setParticipants((prev) => [...prev.filter((x) => x.user_id !== p.user_id), p]);
          } else if (payload.eventType === "UPDATE") {
            setParticipants((prev) => prev.map((x) => x.user_id === p.user_id ? p : x));
          } else if (payload.eventType === "DELETE") {
            setParticipants((prev) => prev.filter((x) => x.id !== (payload.old as Participant).id));
          }
        }
      )
      .subscribe();

    channelRef.current = channel;
    return () => { supabase.current.removeChannel(channel); };
  }, [roomId]);

  // ── Start race (host only) ───────────────────────────────────
  const handleStart = async () => {
    if (starting || participants.length < 1) return;
    setStarting(true);

    // Countdown: 3 → 2 → 1 → 0 (GO)
    setCountdown(3);
    await supabase.current.from("race_rooms").update({ status: "countdown" }).eq("id", roomId);

    await new Promise((r) => setTimeout(r, 1000)); setCountdown(2);
    await new Promise((r) => setTimeout(r, 1000)); setCountdown(1);
    await new Promise((r) => setTimeout(r, 1000)); setCountdown(0);
    await new Promise((r) => setTimeout(r, 700));

    setCountdown(null);
    setRaceStartMs(Date.now());
    setRaceActive(true);
    await supabase.current.from("race_rooms")
      .update({ status: "active", started_at: new Date().toISOString() })
      .eq("id", roomId);

    setStarting(false);
  };

  // ── Progress callback ────────────────────────────────────────
  const handleProgress = useCallback((pos: number, wpm: number, accuracy: number) => {
    fetch("/api/race/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, progress: pos, wpm, accuracy }),
    }).catch(() => {});
  }, [roomId]);

  // ── Finish callback ──────────────────────────────────────────
  const handleFinish = useCallback((wpm: number, accuracy: number) => {
    fetch("/api/race/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, progress: room?.passage.length ?? 0, wpm, accuracy, finished: true }),
    }).catch(() => {});
  }, [roomId, room?.passage.length]);

  if (loading) return (
    <div className="flex justify-center py-20">
      <Loader2 size={24} className="animate-spin text-muted-foreground" />
    </div>
  );

  if (error) return (
    <div className="text-center py-16 text-muted-foreground">{error}</div>
  );

  if (!room) return null;

  const isFinished = room.status === "finished" || participants.every((p) => p.finished);
  const myParticipant = participants.find((p) => p.user_id === currentUserId);
  const passageLen = room.passage.length;

  return (
    <div className="flex flex-col gap-6">

      {/* Room info bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Zap size={16} className="text-yellow-400" />
          <span className="font-mono text-xs text-muted-foreground">Room #{roomId}</span>
          <span className={cn(
            "text-[10px] font-mono px-2 py-0.5 rounded border",
            room.status === "waiting"   && "border-blue-500/40 text-blue-400",
            room.status === "countdown" && "border-yellow-500/40 text-yellow-400",
            room.status === "active"    && "border-emerald-500/40 text-emerald-400",
            room.status === "finished"  && "border-muted-foreground/40 text-muted-foreground",
          )}>
            {room.status}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
          <Users size={12} />
          <span>{participants.length}/{room.max_players}</span>
        </div>
      </div>

      {/* Main content */}
      {isFinished ? (
        <ResultsPanel participants={participants} myUserId={currentUserId} />
      ) : (
        <>
          {/* Progress bars for all players */}
          <div className="flex flex-col gap-2">
            {participants
              .sort((a, b) => b.progress - a.progress)
              .map((p, i) => (
                <PlayerBar
                  key={p.id}
                  p={p}
                  passageLen={passageLen}
                  isMe={p.user_id === currentUserId}
                  position={i}
                />
              ))}
            {participants.length === 0 && (
              <p className="text-muted-foreground text-sm text-center py-4">Waiting for players…</p>
            )}
          </div>

          {/* Typing area */}
          {room.status === "waiting" && (
            <div className="border border-dashed border-border rounded p-6 text-center flex flex-col items-center gap-3">
              <p className="text-muted-foreground text-sm">
                {participants.length === 1
                  ? "Share this URL to invite others, or start solo"
                  : `${participants.length} players ready`}
              </p>
              <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground/60 bg-muted px-3 py-1.5 rounded">
                {window?.location?.href}
              </div>
              {isHost && (
                <Button onClick={handleStart} disabled={starting} className="gap-2 mt-1">
                  {starting ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                  {participants.length === 1 ? "Start Solo Race" : "Start Race"}
                </Button>
              )}
              {!isHost && (
                <p className="text-xs text-muted-foreground">Waiting for the host to start…</p>
              )}
            </div>
          )}

          {(room.status === "countdown" || room.status === "active") && (
            <div className="relative">
              {countdown !== null && <CountdownOverlay count={countdown} />}
              <RaceTyping
                passage={room.passage}
                onProgress={handleProgress}
                onFinish={handleFinish}
                disabled={countdown !== null || !raceActive || !!myParticipant?.finished}
              />
            </div>
          )}
        </>
      )}

      {/* Race again button */}
      {isFinished && isHost && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={async () => {
              const res = await fetch("/api/race/create", { method: "POST" });
              const data = await res.json() as { roomId: string };
              if (data.roomId) window.location.href = `/race/${data.roomId}`;
            }}
            className="gap-2"
          >
            <ArrowRight size={14} /> New Race
          </Button>
        </div>
      )}
    </div>
  );
}
