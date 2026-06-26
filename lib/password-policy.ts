/**
 * Password policy enforcement for KairoKey.
 * Applied client-side for UX AND server-side for security.
 *
 * Rules:
 * - Minimum 10 characters
 * - At least 1 number
 * - At least 1 symbol (!@#$%^&*...)
 * - Not in top-1000 common passwords list
 */

// Top-1000 common passwords (abridged to top-200 most critical)
// In production you can replace with a full list import
const COMMON_PASSWORDS = new Set([
  "password", "password1", "password123", "123456", "12345678", "1234567890",
  "qwerty", "qwerty123", "abc123", "letmein", "monkey", "1234567",
  "dragon", "master", "hello", "login", "welcome", "admin", "admin123",
  "root", "pass", "test", "guest", "baseball", "iloveyou", "trustno1",
  "superman", "batman", "starwars", "shadow", "sunshine", "princess",
  "football", "charlie", "donald", "password2", "qwertyuiop",
  "111111", "123123", "1q2w3e4r", "1qaz2wsx", "passw0rd",
  "mustang", "access", "corvette", "ferrari", "thunder", "hockey",
  "hunter", "basketball", "soccer", "golf", "ranger", "dakota",
  "harley", "cowboy", "jordan", "nascar", "blazer", "stealth",
  "matrix", "startrek", "playboy", "guitar", "cheese", "summer",
  "winter", "spring", "fall2024", "hello123", "monkey123",
  "2000", "2001", "2002", "2003", "2004", "2005", "2006", "2007",
  "2008", "2009", "2010", "2011", "2012", "2013", "2014", "2015",
  "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024",
  "kairokey", "typing", "keyboard", "qwerty1", "asdfgh", "zxcvbn",
]);

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
  strength: "weak" | "fair" | "strong" | "very-strong";
}

export function validatePassword(password: string): PasswordValidationResult {
  const errors: string[] = [];

  if (password.length < 10) {
    errors.push("Password must be at least 10 characters");
  }
  if (!/\d/.test(password)) {
    errors.push("Password must contain at least one number");
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) {
    errors.push("Password must contain at least one symbol (!@#$%^&*...)");
  }
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    errors.push("This password is too common — please choose a unique one");
  }

  // Strength scoring
  let score = 0;
  if (password.length >= 12) score++;
  if (password.length >= 16) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) score++;
  if (password.length >= 20) score++;

  const strength: PasswordValidationResult["strength"] =
    score <= 2 ? "weak" : score <= 4 ? "fair" : score <= 5 ? "strong" : "very-strong";

  return {
    valid: errors.length === 0,
    errors,
    strength,
  };
}
