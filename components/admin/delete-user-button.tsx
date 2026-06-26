"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, AlertTriangle, Loader2 } from "lucide-react";

interface DeleteUserButtonProps {
  userId: string;
  userEmail: string;
}

export function DeleteUserButton({ userId, userEmail }: DeleteUserButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConfirmed = confirm.trim() === userEmail;

  async function handleDelete() {
    if (!isConfirmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Unknown error"); setLoading(false); return; }
      router.push("/admin/users");
      router.refresh();
    } catch {
      setError("Network error, try again");
      setLoading(false);
    }
  }

  return (
    <div className="mt-8 border border-red-900/40 bg-red-950/10 rounded p-5">
      <div className="flex items-center gap-2 mb-1">
        <AlertTriangle size={13} className="text-red-500" />
        <span className="text-[11px] font-mono text-red-400 uppercase tracking-widest">Danger Zone</span>
      </div>
      <p className="text-xs font-mono text-[#6b6560] mb-4">
        Permanently delete this account and all associated data (sessions, analytics, profile). This cannot be undone.
      </p>
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-red-400 border border-red-900/50 px-3 py-1.5 rounded hover:bg-red-950/40 transition-colors"
        >
          <Trash2 size={11} />
          Delete User Permanently
        </button>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-xs font-mono text-[#9a948e]">
            Type the user email to confirm: <span className="text-[#e8e4e0]">{userEmail}</span>
          </p>
          <input
            type="text"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={userEmail}
            autoFocus
            className="w-full bg-[#0f0e0c] border border-[#2a2724] rounded px-3 py-2 text-xs font-mono text-[#e8e4e0] placeholder:text-[#3a3530] focus:outline-none focus:border-red-800"
          />
          {error && <p className="text-xs font-mono text-red-400">{error}</p>}
          <div className="flex items-center gap-2">
            <button
              onClick={handleDelete}
              disabled={!isConfirmed || loading}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-red-300 border border-red-700 px-3 py-1.5 rounded hover:bg-red-900/30 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 size={11} className="animate-spin" /> : <Trash2 size={11} />}
              {loading ? "Deleting..." : "Permanently Delete"}
            </button>
            <button
              onClick={() => { setOpen(false); setConfirm(""); setError(null); }}
              disabled={loading}
              className="text-xs font-mono text-[#6b6560] hover:text-[#9a948e] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}