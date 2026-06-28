"use client";

import { useState, useEffect, useCallback } from "react";
import { Key, Plus, Trash2, Copy, Check, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  last_used_at: string | null;
  created_at: string;
}

function timeAgo(iso: string | null): string {
  if (!iso) return "Never";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${d}d ago`;
}

export function ApiKeysSection() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [newKeyName, setNewKeyName] = useState("");
  const [creating, setCreating] = useState(false);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [error, setError] = useState("");

  const fetchKeys = useCallback(async () => {
    const res = await fetch("/api/user/keys");
    if (res.ok) {
      const data = await res.json();
      setKeys(data.keys ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchKeys(); }, [fetchKeys]);

  const handleCreate = async () => {
    if (!newKeyName.trim()) { setError("Enter a name for the key."); return; }
    setCreating(true);
    setError("");
    const res = await fetch("/api/user/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newKeyName.trim() }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Failed to create key."); setCreating(false); return; }
    setRevealedKey(data.plainKey);
    setNewKeyName("");
    await fetchKeys();
    setCreating(false);
  };

  const handleCopy = async () => {
    if (!revealedKey) return;
    await navigator.clipboard.writeText(revealedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRevoke = async (id: string) => {
    setRevoking(id);
    const res = await fetch(`/api/user/keys/${id}`, { method: "DELETE" });
    if (res.ok) {
      setKeys((prev) => prev.filter((k) => k.id !== id));
    }
    setRevoking(null);
  };

  return (
    <section className="border border-border rounded p-6 flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Key size={14} className="text-muted-foreground" />
        <h2 className="text-sm font-mono font-medium uppercase tracking-widest">API Keys</h2>
      </div>

      <p className="text-sm text-muted-foreground leading-relaxed">
        Use API keys to access your typing data from external apps, scripts, or dashboards.
        Keys grant <strong className="text-foreground">read-only</strong> access to your data.
      </p>

      {/* Revealed key — shown once */}
      {revealedKey && (
        <div className="border border-emerald-800 bg-emerald-950/30 rounded p-4 flex flex-col gap-3">
          <p className="text-xs text-emerald-400 font-mono uppercase tracking-widest">
            ✓ Key created — copy it now. You will not see it again.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs font-mono bg-background border border-border rounded px-3 py-2 text-foreground break-all">
              {revealedKey}
            </code>
            <button
              onClick={handleCopy}
              className="shrink-0 p-2 border border-border rounded hover:bg-accent transition-colors"
              title="Copy"
            >
              {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
            </button>
          </div>
          <button
            onClick={() => setRevealedKey(null)}
            className="text-xs text-muted-foreground underline underline-offset-2 text-left"
          >
            I have copied it — dismiss
          </button>
        </div>
      )}

      {/* Create new key */}
      <div className="flex flex-col gap-3">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest">New Key</p>
        <div className="flex gap-2">
          <Input
            placeholder="e.g. Raycast, GitHub README, Discord bot"
            value={newKeyName}
            onChange={(e) => { setNewKeyName(e.target.value); setError(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
            maxLength={50}
            className="flex-1 text-sm"
          />
          <Button
            onClick={handleCreate}
            disabled={creating || keys.length >= 5}
            loading={creating}
            className="gap-1.5 shrink-0"
            variant="outline"
          >
            <Plus size={13} />
            Generate
          </Button>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        {keys.length >= 5 && (
          <p className="text-xs text-muted-foreground">Maximum 5 keys reached. Revoke one to create a new one.</p>
        )}
      </div>

      {/* Existing keys */}
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
          Active Keys ({keys.length}/5)
        </p>

        {loading ? (
          <p className="text-xs text-muted-foreground">Loading...</p>
        ) : keys.length === 0 ? (
          <p className="text-xs text-muted-foreground">No keys yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {keys.map((key) => (
              <div
                key={key.id}
                className="flex items-center justify-between gap-4 border border-border rounded px-4 py-3"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm font-medium truncate">{key.name}</span>
                  <span className="text-xs text-muted-foreground font-mono">
                    {key.key_prefix}••••••••••••••••••••
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    Last used: {timeAgo(key.last_used_at)}
                  </span>
                  <button
                    onClick={() => handleRevoke(key.id)}
                    disabled={revoking === key.id}
                    className="p-1.5 rounded border border-border text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                    title="Revoke key"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* API reference */}
      <div className="border border-border rounded p-4 flex flex-col gap-3">
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Quick Reference</p>
        <div className="flex flex-col gap-2">
          {[
            ["Profile + stats", "GET /api/v1/me"],
            ["Recent sessions", "GET /api/v1/me/sessions?limit=10"],
            ["Full stats by mode", "GET /api/v1/me/stats"],
            ["Best session ever", "GET /api/v1/me/best"],
          ].map(([label, endpoint]) => (
            <div key={endpoint} className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-36 shrink-0">{label}</span>
              <code className="text-xs font-mono text-foreground bg-accent px-2 py-0.5 rounded">{endpoint}</code>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Pass <code className="font-mono bg-accent px-1 rounded">Authorization: Bearer YOUR_KEY</code> header on every request.
        </p>
      </div>
    </section>
  );
}