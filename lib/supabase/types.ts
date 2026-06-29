// TypeScript database type definitions for Supabase
// Generated from the schema in 001_initial_schema.sql
// In production: use `npx supabase gen types typescript --project-id <id>` to auto-generate

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Persona = "coder" | "office" | "school";

export type CurriculumDifficulty = "easy" | "medium" | "hard" | "boss";


export type TypingMode =
  | "code"
  | "academic"
  | "casual"
  | "syntax"
  | "custom"
  | "topic"
  | "interview"
  | "compose"
  | "quote"
  | "lesson"
  | "office";

export type KeystrokeCategory =
  | "letter"
  | "digit"
  | "punctuation"
  | "symbol"
  | "whitespace";

export type Finger =
  | "left-pinky"
  | "left-ring"
  | "left-middle"
  | "left-index"
  | "left-thumb"
  | "right-thumb"
  | "right-index"
  | "right-middle"
  | "right-ring"
  | "right-pinky";

export interface KeystrokeEntry {
  char: string;
  timestamp: number;  // performance.now() relative ms
  correct: boolean;
  finger: Finger;
  category: KeystrokeCategory;
  latencyMs?: number;
}

export interface CategoryLatencyStats {
  avgMs: number;
  errorRate: number;
  count: number;
}

export interface FingerLatencyStats {
  avgMs: number;
  errorRate: number;
  count: number;
  mostMistyped: string | null;
}

export interface SourceCitation {
  title: string;
  url: string;
  snippet: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          user_id:            string;
          display_name:       string;
          persona:            Persona;
          created_at:         string;
          updated_at:         string;
          // Migration 002 — Streak system + Personal Bests
          current_streak:     number;
          longest_streak:     number;
          last_practice_date: string | null;
          personal_bests:     Json;
          // Migration 004 — Lessons
          completed_lessons:  Json;
        };
        Insert: {
          user_id:             string;
          display_name?:       string;
          persona?:            Persona;
          created_at?:         string;
          updated_at?:         string;
          current_streak?:     number;
          longest_streak?:     number;
          last_practice_date?: string | null;
          personal_bests?:     Json;
          completed_lessons?:  Json;
        };
        Update: {
          display_name?:       string;
          persona?:            Persona;
          updated_at?:         string;
          current_streak?:     number;
          longest_streak?:     number;
          last_practice_date?: string | null;
          personal_bests?:     Json;
          completed_lessons?:  Json;
        };
      };
      typing_sessions: {
        Row: {
          id:              string;
          user_id:         string;
          mode:            TypingMode;
          persona:         Persona;
          wpm:             number;
          accuracy:        number;
          duration_ms:     number;
          char_count:      number;
          keystroke_log:   Json | null;
          category_latency: Json | null;
          finger_latency:  Json | null;
          coach_summary:      string | null;
          language:           string | null;
          topic:              string | null;
          curriculum_chapter: number | null;
          created_at:         string;
        };
        Insert: {
          id?:              string;
          user_id:          string;
          mode:             TypingMode;
          persona?:         Persona;
          wpm:              number;
          accuracy:         number;
          duration_ms:      number;
          char_count:       number;
          keystroke_log?:   Json | null;
          category_latency?: Json | null;
          finger_latency?:  Json | null;
          coach_summary?:      string | null;
          language?:           string | null;
          topic?:              string | null;
          curriculum_chapter?: number | null;
          created_at?:         string;
        };
        Update: {
          coach_summary?: string | null;
        };
      };
      custom_topics: {
        Row: {
          id:                string;
          user_id:           string;
          topic_text:        string;
          generated_corpus:  string;
          source_summary:    Json | null;
          created_at:        string;
        };
        Insert: {
          id?:               string;
          user_id:           string;
          topic_text:        string;
          generated_corpus:  string;
          source_summary?:   Json | null;
          created_at?:       string;
        };
        Update: {
          generated_corpus?: string;
          source_summary?:   Json | null;
        };
      };
      race_rooms: {
        Row: {
          id:             string;
          passage:        string;
          status:         "waiting" | "countdown" | "active" | "paused" | "finished";
          host_id:        string | null;
          max_players:    number;
          created_at:     string;
          started_at:     string | null;
          timer_seconds:  number | null;
          paused_at:      string | null;
          pause_total_ms: number;
          topic:          string | null;
        };
        Insert: {
          id?:             string;
          passage:         string;
          status?:         "waiting" | "countdown" | "active" | "paused" | "finished";
          host_id?:        string | null;
          max_players?:    number;
          created_at?:     string;
          started_at?:     string | null;
          timer_seconds?:  number | null;
          paused_at?:      string | null;
          pause_total_ms?: number;
          topic?:          string | null;
        };
        Update: {
          status?:         "waiting" | "countdown" | "active" | "paused" | "finished";
          started_at?:     string | null;
          timer_seconds?:  number | null;
          paused_at?:      string | null;
          pause_total_ms?: number;
          topic?:          string | null;
        };
      };
      race_participants: {
        Row: {
          id:              string;
          room_id:         string;
          user_id:         string;
          display_name:    string;
          progress:        number;
          wpm:             number;
          accuracy:        number;
          finished:        boolean;
          finish_position: number | null;
          joined_at:       string;
          finished_at:     string | null;
        };
        Insert: {
          id?:              string;
          room_id:          string;
          user_id:          string;
          display_name?:    string;
          progress?:        number;
          wpm?:             number;
          accuracy?:        number;
          finished?:        boolean;
          finish_position?: number | null;
          joined_at?:       string;
          finished_at?:     string | null;
        };
        Update: {
          progress?:        number;
          wpm?:             number;
          accuracy?:        number;
          finished?:        boolean;
          finish_position?: number | null;
          finished_at?:     string | null;
        };
      };
      curriculum_progress: {
        Row: {
          user_id:           string;
          current_chapter:   number;
          unlocked_chapters: number[];
          chapter_attempts:  Json;
          graduated_at:      string | null;
          created_at:        string;
        };
        Insert: {
          user_id:            string;
          current_chapter?:   number;
          unlocked_chapters?: number[];
          chapter_attempts?:  Json;
          graduated_at?:      string | null;
          created_at?:        string;
        };
        Update: {
          current_chapter?:   number;
          unlocked_chapters?: number[];
          chapter_attempts?:  Json;
          graduated_at?:      string | null;
        };
      };
      curriculum_content: {
        Row: {
          id:           string;
          unit:         number;
          chapter:      number;
          difficulty:   CurriculumDifficulty;
          content_text: string;
          created_at:   string;
        };
        Insert: {
          id?:          string;
          unit:         number;
          chapter:      number;
          difficulty:   CurriculumDifficulty;
          content_text: string;
          created_at?:  string;
        };
        Update: {
          content_text?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_leaderboard: {
        Args: { p_mode?: string | null };
        Returns: Array<{
          display_name:  string;
          best_wpm:      number;
          avg_accuracy:  number;
          session_count: number;
          rank:          number;
        }>;
      };
    };
    Enums: {
      persona:      Persona;
      typing_mode:  TypingMode;
    };
  };
}

