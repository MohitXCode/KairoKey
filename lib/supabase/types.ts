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

export type Persona = "coder" | "college" | "school";

export type TypingMode =
  | "code"
  | "academic"
  | "casual"
  | "syntax"
  | "custom"
  | "topic"
  | "interview"
  | "compose"
  | "ghost";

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

export interface GhostReplayEntry {
  c: string;   // character typed
  t: number;   // relative timestamp in ms from session start
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          user_id: string;
          display_name: string;
          persona: Persona;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          display_name?: string;
          persona?: Persona;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string;
          persona?: Persona;
          updated_at?: string;
        };
      };
      typing_sessions: {
        Row: {
          id: string;
          user_id: string;
          mode: TypingMode;
          persona: Persona;
          wpm: number;
          accuracy: number;
          duration_ms: number;
          char_count: number;
          keystroke_log: Json | null;
          category_latency: Json | null;
          finger_latency: Json | null;
          coach_summary: string | null;
          language: string | null;
          topic: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          mode: TypingMode;
          persona?: Persona;
          wpm: number;
          accuracy: number;
          duration_ms: number;
          char_count: number;
          keystroke_log?: Json | null;
          category_latency?: Json | null;
          finger_latency?: Json | null;
          coach_summary?: string | null;
          language?: string | null;
          topic?: string | null;
          created_at?: string;
        };
        Update: {
          coach_summary?: string | null;
        };
      };
      custom_topics: {
        Row: {
          id: string;
          user_id: string;
          topic_text: string;
          generated_corpus: string;
          source_summary: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          topic_text: string;
          generated_corpus: string;
          source_summary?: Json | null;
          created_at?: string;
        };
        Update: {
          generated_corpus?: string;
          source_summary?: Json | null;
        };
      };
      ghost_sessions: {
        Row: {
          id: string;
          user_id: string;
          mode: TypingMode;
          persona: Persona;
          wpm: number;
          replay_data: Json;
          passage_hash: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          mode: TypingMode;
          persona?: Persona;
          wpm: number;
          replay_data: Json;
          passage_hash: string;
          created_at?: string;
        };
        Update: {
          wpm?: number;
          replay_data?: Json;
          passage_hash?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      persona: Persona;
      typing_mode: TypingMode;
    };
  };
}
