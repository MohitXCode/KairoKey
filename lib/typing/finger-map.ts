/**
 * QWERTY touch-typing finger assignment map.
 * Every key on a standard QWERTY keyboard mapped to its correct finger.
 *
 * Convention:
 *   lp = left pinky    lr = left ring     lm = left middle   li = left index
 *   lt = left thumb    rt = right thumb   ri = right index   rm = right middle
 *   rr = right ring    rp = right pinky
 */

import type { Finger } from "@/lib/supabase/types";

// Abbreviated finger codes for compact storage in keystroke_log
export type FingerCode = "lp" | "lr" | "lm" | "li" | "lt" | "rt" | "ri" | "rm" | "rr" | "rp";

const FINGER_CODE_TO_FULL: Record<FingerCode, Finger> = {
  lp: "left-pinky",
  lr: "left-ring",
  lm: "left-middle",
  li: "left-index",
  lt: "left-thumb",
  rt: "right-thumb",
  ri: "right-index",
  rm: "right-middle",
  rr: "right-ring",
  rp: "right-pinky",
};

export function fingerCodeToFull(code: FingerCode): Finger {
  return FINGER_CODE_TO_FULL[code];
}

/**
 * Maps each key character → finger code.
 * Includes lowercase letters, uppercase (same finger as lowercase),
 * digits, punctuation, and common symbols.
 */
const KEY_FINGER_MAP: Record<string, FingerCode> = {
  // ─── Row 0 (digits + symbols) ────────────────────────────
  "`": "lp", "~": "lp",
  "1": "lp", "!": "lp",
  "2": "lr", "@": "lr",
  "3": "lm", "#": "lm",
  "4": "li", "$": "li",
  "5": "li", "%": "li",
  "6": "ri", "^": "ri",
  "7": "ri", "&": "ri",
  "8": "rm", "*": "rm",
  "9": "rr", "(": "rr",
  "0": "rp", ")": "rp",
  "-": "rp", "_": "rp",
  "=": "rp", "+": "rp",

  // ─── Row 1 (QWERTY) ─────────────────────────────────────
  "q": "lp", "Q": "lp",
  "w": "lr", "W": "lr",
  "e": "lm", "E": "lm",
  "r": "li", "R": "li",
  "t": "li", "T": "li",
  "y": "ri", "Y": "ri",
  "u": "ri", "U": "ri",
  "i": "rm", "I": "rm",
  "o": "rr", "O": "rr",
  "p": "rp", "P": "rp",
  "[": "rp", "{": "rp",
  "]": "rp", "}": "rp",
  "\\": "rp", "|": "rp",

  // ─── Row 2 (ASDF) ────────────────────────────────────────
  "a": "lp", "A": "lp",
  "s": "lr", "S": "lr",
  "d": "lm", "D": "lm",
  "f": "li", "F": "li",
  "g": "li", "G": "li",
  "h": "ri", "H": "ri",
  "j": "ri", "J": "ri",
  "k": "rm", "K": "rm",
  "l": "rr", "L": "rr",
  ";": "rp", ":": "rp",
  "'": "rp", "\"": "rp",

  // ─── Row 3 (ZXCV) ────────────────────────────────────────
  "z": "lp", "Z": "lp",
  "x": "lr", "X": "lr",
  "c": "lm", "C": "lm",
  "v": "li", "V": "li",
  "b": "li", "B": "li",
  "n": "ri", "N": "ri",
  "m": "ri", "M": "ri",
  ",": "rm", "<": "rm",
  ".": "rr", ">": "rr",
  "/": "rp", "?": "rp",

  // ─── Special keys ─────────────────────────────────────────
  " ": "lt",   // Space — left or right thumb (convention: left thumb)
  "Tab": "lp",
  "Enter": "rp",
  "Backspace": "rp",
  "Shift": "lp", // Left shift
  "CapsLock": "lp",
};

export function getFingerForKey(char: string): FingerCode {
  return KEY_FINGER_MAP[char] ?? "ri"; // Default to right index if unknown
}

export function getFullFingerForKey(char: string): Finger {
  const code = getFingerForKey(char);
  return fingerCodeToFull(code);
}

export const ALL_FINGERS: FingerCode[] = [
  "lp", "lr", "lm", "li", "lt",
  "rt", "ri", "rm", "rr", "rp",
];

export const FINGER_LABELS: Record<FingerCode, string> = {
  lp: "L. Pinky",
  lr: "L. Ring",
  lm: "L. Middle",
  li: "L. Index",
  lt: "L. Thumb",
  rt: "R. Thumb",
  ri: "R. Index",
  rm: "R. Middle",
  rr: "R. Ring",
  rp: "R. Pinky",
};
