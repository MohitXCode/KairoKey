import type { User } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

/**
 * Global switch to disable authentication and enable Open Guest Mode.
 * When true, anyone can experience all features without logging in.
 * Can be controlled via NEXT_PUBLIC_DISABLE_AUTH / DISABLE_AUTH env var or set directly.
 */
export const IS_AUTH_DISABLED =
  process.env.NEXT_PUBLIC_DISABLE_AUTH === "false" ||
  process.env.DISABLE_AUTH === "false"
    ? false
    : true; // Default to true (Open Guest Mode active)

export const GUEST_USER_ID = "00000000-0000-0000-0000-000000000001";

export const GUEST_USER: User = {
  id: GUEST_USER_ID,
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: { display_name: "Guest Explorer" },
  aud: "authenticated",
  confirmation_sent_at: "",
  recovery_sent_at: "",
  email_change_sent_at: "",
  new_email: "",
  invited_at: "",
  action_link: "",
  email: "guest@kairokey.dev",
  phone: "",
  created_at: "2026-01-01T00:00:00.000Z",
  confirmed_at: "2026-01-01T00:00:00.000Z",
  email_confirmed_at: "2026-01-01T00:00:00.000Z",
  last_sign_in_at: "2026-01-01T00:00:00.000Z",
  role: "authenticated",
  updated_at: "2026-01-01T00:00:00.000Z",
  identities: [],
  is_anonymous: false,
  factors: [],
};

export const GUEST_PROFILE: Database["public"]["Tables"]["profiles"]["Row"] = {
  user_id: GUEST_USER_ID,
  display_name: "Guest Explorer",
  persona: "coder",
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  streak_count: 7,
  longest_streak: 15,
  last_active_date: new Date().toISOString().split("T")[0],
  pb_code_wpm: 88,
  pb_code_acc: 98.5,
  pb_academic_wpm: 80,
  pb_academic_acc: 97.2,
  pb_casual_wpm: 94,
  pb_casual_acc: 99.1,
  pb_syntax_wpm: 72,
  pb_syntax_acc: 96.0,
  pb_topic_wpm: 84,
  pb_topic_acc: 97.5,
  pb_interview_wpm: 76,
  pb_interview_acc: 95.8,
  pb_custom_wpm: 90,
  pb_custom_acc: 98.0,
  pb_office_wpm: 85,
  pb_office_acc: 97.0,
};
