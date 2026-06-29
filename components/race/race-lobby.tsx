"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Plus, Zap, Users, Loader2, RefreshCw, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface Room {
  id:          string;
  status:      string;
  max_players: number;
  created_at:  string;
  _count?:     number; // participant count
}

export function RaceLobby({ currentUserId }: { currentUserId: string }) {
  const router   = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [rooms,    setRooms]    = useState<Room[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [creating, setCreating] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const LOBBY_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("race_rooms")
      .select("id, status, max_players, created_at")
      .eq("status", "waiting")
      .order("created_at", { ascending: false })
      .limit(20);

    if (!data) { setLoading(false); return; }

    // Filter out rooms older than 5 minutes (expired, nobody joined)
    const now = Date.now();
    const fresh = data.filter((r) => now - new Date(r.created_at).getTime() < LOBBY_EXPIRY_MS);

    // Fetch participant counts for each fresh room
    const withCounts = await Promise.all(fresh.map(async (room) => {
      const { count } = await supabase
        .from("race_participants")
        .select("id", { count: "exact", head: true })
        .eq("room_id", room.id);
      return { ...room, _count: count ?? 0 };
    }));

    setRooms(withCounts);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await fetch("/api/race/create", { method: "POST" });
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
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId }),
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
        <Button onClick={handleCreate} disabled={creating} className="gap-2">
          {creating
            ? <Loader2 size={14} className="animate-spin" />
            : <Plus size={14} />}
          Create Race
        </Button>
      </div>

      {/* How it works */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { icon: "🏠", title: "Create or Join", desc: "Create a room or join an open one below" },
          { icon: "⚡", title: "Type Together",  desc: "Everyone types the same passage live" },
          { icon: "🏆", title: "Win by Speed",   desc: "First to finish wins — WPM decides ties" },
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
            <Button onClick={handleCreate} disabled={creating} variant="outline" size="sm" className="mt-4 gap-2">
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
                  <span className={cn(
                    "text-[10px] font-mono px-1.5 py-0.5 rounded border",
                    "border-blue-500/40 text-blue-400"
                  )}>
                    waiting
                  </span>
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
