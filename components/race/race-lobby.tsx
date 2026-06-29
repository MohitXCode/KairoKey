"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Plus, Zap, Users, Loader2, RefreshCw, LogIn, Timer, X, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface Room {
  id:          string;
  status:      string;
  max_players: number;
  created_at:  string;
  timer_seconds: number | null;
  _count?:     number;
}

// ── Timer options ─────────────────────────────────────────────
const PRESET_TIMERS = [
  { label: "No timer",  seconds: null,        desc: "Finish the passage first" },
  { label: "1 min",     seconds: 60,          desc: "Fast sprint" },
  { label: "3 min",     seconds: 180,         desc: "Medium race" },
  { label: "5 min",     seconds: 300,         desc: "Full endurance" },
] as const;

function formatTimer(seconds: number | null): string {
  if (!seconds) return "Passage";
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m}m ${s}s` : `${m} min`;
}

// ── Create Race Panel (inline) ────────────────────────────────
function CreateRacePanel({
  onClose,
  onCreate,
  creating,
}: {
  onClose:   () => void;
  onCreate:  (timerSeconds: number | null, topic: string | null) => void;
  creating:  boolean;
}) {
  const [selected,   setSelected]   = useState<number | null>(null);
  const [customMin,  setCustomMin]  = useState("");
  const [showCustom, setShowCustom] = useState(false);
  const [topic,      setTopic]      = useState("");

  const PRESET_TOPICS = ["Space", "Sports", "Nature", "Technology", "History", "Food", "Travel", "Science"];

  const effectiveSeconds = showCustom
    ? (parseFloat(customMin) > 0 ? Math.round(parseFloat(customMin) * 60) : null)
    : selected;

  const customValid = !showCustom || (parseFloat(customMin) > 0 && parseFloat(customMin) <= 60);
  const effectiveTopic = topic.trim() || null;

  return (
    <div className="border border-border rounded-xl bg-card p-5 flex flex-col gap-5 animate-in slide-in-from-top-2 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Timer size={15} className="text-yellow-400" />
          <span className="text-sm font-semibold">New Race Options</span>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
          <X size={14} />
        </button>
      </div>

      {/* Timer selection */}
      <div>
        <p className="text-xs text-muted-foreground mb-3 font-mono uppercase tracking-widest">Race timer</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PRESET_TIMERS.map((opt) => {
            const isSelected = !showCustom && selected === opt.seconds;
            return (
              <button
                key={opt.label}
                onClick={() => { setSelected(opt.seconds); setShowCustom(false); }}
                className={cn(
                  "text-left border rounded-lg p-3 transition-all duration-150 cursor-pointer",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isSelected
                    ? "border-foreground bg-accent"
                    : "border-border bg-card/50 hover:border-muted-foreground"
                )}
              >
                <p className="font-semibold text-sm">{opt.label}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Custom option */}
        <div className="mt-2">
          <button
            onClick={() => { setShowCustom(true); setSelected(null); }}
            className={cn(
              "w-full text-left border rounded-lg p-3 transition-all duration-150 cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              showCustom
                ? "border-foreground bg-accent"
                : "border-border bg-card/50 hover:border-muted-foreground"
            )}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm">Custom</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Enter minutes (e.g. 2, 7, 10)</p>
              </div>
              {showCustom && (
                <input
                  type="number"
                  min={0.5}
                  max={60}
                  step={0.5}
                  placeholder="min"
                  value={customMin}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setCustomMin(e.target.value)}
                  className="w-20 h-8 text-center font-mono text-sm bg-background border border-border rounded px-2 focus:outline-none focus:ring-2 focus:ring-ring"
                  autoFocus
                />
              )}
            </div>
          </button>
        </div>
      </div>

      {/* Topic selection */}
      <div>
        <p className="text-xs text-muted-foreground mb-3 font-mono uppercase tracking-widest">Passage topic</p>
        <div className="relative">
          <input
            type="text"
            placeholder="Type a topic or pick a preset…"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={100}
            className="w-full h-9 text-sm bg-background border border-border rounded-lg px-3 pr-8 focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {topic && (
            <button
              onClick={() => setTopic("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X size={12} />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {PRESET_TOPICS.map((t) => (
            <button
              key={t}
              onClick={() => setTopic(topic === t ? "" : t)}
              className={cn(
                "text-[11px] font-mono px-2 py-1 rounded border transition-all",
                topic === t
                  ? "border-foreground bg-accent text-foreground"
                  : "border-border text-muted-foreground hover:border-muted-foreground"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Summary + CTA */}
      <div className="flex items-center justify-between gap-3 pt-1 border-t border-border">
        <div className="text-xs text-muted-foreground space-y-0.5">
          <div>Mode: <span className="text-foreground font-medium">{effectiveSeconds ? `Timed — ${formatTimer(effectiveSeconds)}` : "Passage completion"}</span></div>
          {effectiveTopic && <div>Topic: <span className="text-foreground font-medium">{effectiveTopic}</span></div>}
        </div>
        <Button
          id="create-race-confirm"
          onClick={() => onCreate(effectiveSeconds ?? null, effectiveTopic)}
          disabled={creating || !customValid}
          className="gap-2 shrink-0"
          size="sm"
        >
          Create Room
          <ChevronRight size={13} />
        </Button>
      </div>
    </div>
  );
}

// ── Main Lobby ────────────────────────────────────────────────
export function RaceLobby({ currentUserId }: { currentUserId: string }) {
  const router   = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [rooms,        setRooms]        = useState<Room[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [creating,     setCreating]     = useState(false);
  const [joiningId,    setJoiningId]    = useState<string | null>(null);
  const [showCreate,   setShowCreate]   = useState(false);

  const LOBBY_EXPIRY_MS = 5 * 60 * 1000;

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("race_rooms")
      .select("id, status, max_players, created_at, timer_seconds")
      .eq("status", "waiting")
      .order("created_at", { ascending: false })
      .limit(20);

    if (!data) { setLoading(false); return; }

    const now   = Date.now();
    const fresh = data.filter((r) => now - new Date(r.created_at).getTime() < LOBBY_EXPIRY_MS);

    const withCounts = await Promise.all(fresh.map(async (room) => {
      const { count } = await supabase
        .from("race_participants")
        .select("id", { count: "exact", head: true })
        .eq("room_id", room.id);
      return { ...room, _count: count ?? 0 };
    }));

    setRooms(withCounts as Room[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  const handleCreate = async (timerSeconds: number | null, topic: string | null) => {
    setCreating(true);
    try {
      const res = await fetch("/api/race/create", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ timer_seconds: timerSeconds, topic }),
      });
      const data = await res.json() as { roomId?: string; error?: string };
      if (data.roomId) router.push(`/race/${data.roomId}`);
      else console.error("Create failed:", data.error);
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (roomId: string) => {
    setJoiningId(roomId);
    try {
      const res = await fetch("/api/race/join", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ roomId }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (data.ok) router.push(`/race/${roomId}`);
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="container-main py-8 md:py-12 flex flex-col gap-8">

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="page-h1 flex items-center gap-3">
            <Zap size={26} className="text-yellow-400" />
            Race Mode
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Real-time typing races — compete with others or race solo
          </p>
        </div>
        {!showCreate && (
          <Button
            id="open-create-race"
            onClick={() => setShowCreate(true)}
            className="gap-2"
          >
            <Plus size={14} />
            Create Race
          </Button>
        )}
      </div>

      {/* Inline create panel */}
      {showCreate && (
        <CreateRacePanel
          onClose={() => setShowCreate(false)}
          onCreate={handleCreate}
          creating={creating}
        />
      )}

      {/* How it works */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { icon: "🏠", title: "Create or Join",  desc: "Create a room or join an open one below" },
          { icon: "⚡", title: "Type Together",   desc: "Everyone types the same passage live" },
          { icon: "🏆", title: "Win by Speed",    desc: "Highest WPM in timed mode, or first to finish" },
        ].map(({ icon, title, desc }) => (
          <div key={title} className="border border-border rounded bg-card p-4 flex flex-col gap-2">
            <span className="text-2xl">{icon}</span>
            <span className="text-sm font-semibold">{title}</span>
            <p className="text-xs text-muted-foreground">{desc}</p>
          </div>
        ))}
      </div>

      {/* Open rooms */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold eyebrow">Open Rooms</h2>
          <button
            onClick={fetchRooms}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 size={20} className="animate-spin text-muted-foreground" />
          </div>
        ) : rooms.length === 0 ? (
          <div className="border border-dashed border-border rounded p-8 text-center">
            <p className="text-muted-foreground text-sm">No open rooms — be the first!</p>
            <Button
              onClick={() => setShowCreate(true)}
              disabled={creating}
              variant="outline"
              size="sm"
              className="mt-4 gap-2"
            >
              <Plus size={12} /> Create Race
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="border border-border rounded bg-card px-4 py-3 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-xs text-muted-foreground">#{room.id}</span>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Users size={11} />
                    <span>{room._count}/{room.max_players}</span>
                  </div>
                  {/* Timer badge */}
                  {room.timer_seconds ? (
                    <span className="flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded border border-yellow-500/40 text-yellow-400">
                      <Timer size={9} />
                      {formatTimer(room.timer_seconds)}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-blue-500/40 text-blue-400">
                      passage
                    </span>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleJoin(room.id)}
                  disabled={joiningId === room.id}
                  className="gap-1.5 shrink-0"
                >
                  {joiningId === room.id
                    ? <Loader2 size={12} className="animate-spin" />
                    : <LogIn size={12} />}
                  Join
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
