"use client";

import React, { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Download, Trash2, AlertTriangle, Check, Code2, Briefcase, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Database } from "@/lib/supabase/types";
import type { Persona, Theme } from "@/lib/supabase/types";
import { THEMES, applyTheme, storeTheme, getStoredTheme } from "@/lib/themes";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface SettingsClientProps {
  profile: Profile | null;
  userEmail: string;
}

const PERSONAS = [
  { id: "coder"  as Persona, icon: Code2,        label: "Developer" },
  { id: "office" as Persona, icon: Briefcase,     label: "Office Professional" },
  { id: "school" as Persona, icon: GraduationCap, label: "Learner" },
];

export function SettingsClient({ profile, userEmail }: SettingsClientProps) {
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [persona, setPersona] = useState<Persona>(profile?.persona ?? "coder");
  const [theme, setThemeState] = useState<Theme>(
    (profile?.theme as Theme | undefined) ?? "default-dark"
  );
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteStatus, setDeleteStatus] = useState<"idle" | "confirming" | "deleting" | "error">("idle");
  const [deleteError, setDeleteError] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Apply stored theme on mount (in case server data differs from localStorage)
  useEffect(() => {
    const stored = getStoredTheme();
    applyTheme(stored);
    setThemeState(stored);
  }, []);

  const handleThemeChange = (t: Theme) => {
    setThemeState(t);
    applyTheme(t);
    storeTheme(t);
  };

  const handleSaveProfile = async () => {
    setSaveStatus("saving");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, persona, theme }),
      });
      setSaveStatus(res.ok ? "saved" : "error");
    } catch {
      setSaveStatus("error");
    }
    setTimeout(() => setSaveStatus("idle"), 2500);
  };

  const handleExport = () => {
    window.open("/api/export-data", "_blank");
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      setDeleteError("Enter your password to confirm.");
      return;
    }
    setDeleteStatus("deleting");
    setDeleteError("");

    try {
      const res = await fetch("/api/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });

      if (res.ok) {
        router.push("/");
      } else {
        const data = await res.json() as { error: string };
        setDeleteError(data.error ?? "Failed to delete account.");
        setDeleteStatus("error");
      }
    } catch {
      setDeleteError("Network error — please try again.");
      setDeleteStatus("error");
    }
  };

  return (
    <div className="container-main py-8 md:py-12 flex flex-col gap-10 max-w-2xl">
      <div>
        <h1 className="page-h1 mb-1">Settings</h1>
        <p className="text-muted-foreground text-sm">{userEmail}</p>
      </div>

      {/* Profile section */}
      <section aria-labelledby="profile-heading">
        <h2 id="profile-heading" className="section-h2 mb-5">Profile</h2>
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="settings-name" className="text-sm font-medium">Display Name</label>
            <Input
              id="settings-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              maxLength={50}
              className="max-w-xs"
            />
          </div>

          <div>
            <p className="text-sm font-medium mb-3">Persona</p>
            <div className="flex gap-3 flex-wrap">
              {PERSONAS.map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  onClick={() => setPersona(id)}
                  aria-pressed={persona === id}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2.5 rounded border text-sm transition-all",
                    "focus-ring",
                    persona === id
                      ? "border-foreground bg-card font-medium"
                      : "border-border text-muted-foreground hover:border-muted-foreground"
                  )}
                >
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <Button
            id="settings-save"
            onClick={handleSaveProfile}
            disabled={saveStatus === "saving"}
            className="w-fit gap-1.5"
            size="sm"
          >
            {saveStatus === "saved" ? (
              <><Check size={13} /> Saved</>
            ) : saveStatus === "saving" ? (
              "Saving…"
            ) : (
              "Save Changes"
            )}
          </Button>
          {saveStatus === "error" && (
            <p className="text-xs text-destructive">Failed to save. Please try again.</p>
          )}
        </div>
      </section>

      <div className="border-t border-border" />

      {/* Theme section */}
      <section aria-labelledby="theme-heading">
        <h2 id="theme-heading" className="section-h2 mb-4">Theme</h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {THEMES.map((t) => (
            <button
              key={t.id}
              id={`theme-swatch-${t.id}`}
              onClick={() => handleThemeChange(t.id)}
              aria-pressed={theme === t.id}
              title={t.label}
              className={cn(
                "flex flex-col items-center gap-2 rounded-lg p-3 border text-xs transition-all focus-ring",
                theme === t.id
                  ? "border-foreground bg-card"
                  : "border-border text-muted-foreground hover:border-muted-foreground"
              )}
            >
              {/* Swatch preview */}
              <div
                className="w-10 h-7 rounded border border-black/20 flex items-end overflow-hidden relative"
                style={{ background: t.swatch[0] }}
              >
                <div
                  className="absolute bottom-0 left-0 right-0 h-2"
                  style={{ background: t.swatch[1] }}
                />
                <div
                  className="absolute top-1 left-1.5 right-1.5 h-1 rounded-full opacity-60"
                  style={{ background: t.swatch[2] }}
                />
              </div>
              <span className="font-mono">{t.label}</span>
              {theme === t.id && (
                <Check size={11} className="text-foreground" />
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Data rights section */}
      <section aria-labelledby="data-heading">
        <h2 id="data-heading" className="section-h2 mb-2">Data Rights</h2>
        <p className="text-sm text-muted-foreground mb-5">
          Your data belongs to you. Export everything as JSON or delete your account permanently.
          Deletion is immediate and irreversible — all sessions, profiles, and auth data are removed.
        </p>
        <div className="flex flex-col gap-3">
          <Button
            id="settings-export"
            variant="outline"
            className="w-fit gap-1.5"
            size="sm"
            onClick={handleExport}
          >
            <Download size={13} />
            Export My Data (JSON)
          </Button>

          {deleteStatus !== "confirming" && deleteStatus !== "deleting" && deleteStatus !== "error" ? (
            <Button
              id="settings-delete-init"
              variant="ghost"
              className="w-fit gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
              size="sm"
              onClick={() => setDeleteStatus("confirming")}
            >
              <Trash2 size={13} />
              Delete Account
            </Button>
          ) : (
            <div className="border border-destructive/30 rounded bg-destructive/5 p-5 flex flex-col gap-4 max-w-sm">
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} className="text-destructive" />
                <span className="text-sm font-medium text-destructive">
                  This cannot be undone
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Enter your password to confirm permanent deletion of your account and all data.
              </p>
              <Input
                id="settings-delete-password"
                type="password"
                placeholder="Your password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="border-destructive/40"
                autoComplete="current-password"
              />
              {deleteError && (
                <p className="text-xs text-destructive" role="alert">{deleteError}</p>
              )}
              <div className="flex gap-2">
                <Button
                  id="settings-delete-confirm"
                  size="sm"
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={handleDeleteAccount}
                  disabled={deleteStatus === "deleting"}
                >
                  {deleteStatus === "deleting" ? "Deleting…" : "Delete Forever"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => { setDeleteStatus("idle"); setDeleteError(""); setDeletePassword(""); }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
