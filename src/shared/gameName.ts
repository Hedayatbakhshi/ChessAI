/** Validation and default names for saved games (no dependency, no network). */

export const GAME_NAME_MAX = 80;

const DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const MONTHS = [
  "ژانویه", "فوریه", "مارس", "آوریل", "مه", "ژوئن",
  "ژوئیه", "اوت", "سپتامبر", "اکتبر", "نوامبر", "دسامبر",
];

export function persianNumber(value: number): string {
  return String(value)
    .split("")
    .map((char) => DIGITS[Number(char)] ?? char)
    .join("");
}

/** Returns a clean name or null when the input is missing/invalid. */
export function normalizeGameName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 32 || code === 127) return null;
  }
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length === 0 || name.length > GAME_NAME_MAX) return null;
  return name;
}

/** e.g. «بازی ۲۶ نوامبر ۲۰۲۶» for a record created on 2026-11-26. */
export function defaultGameName(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "بازی بدون نام";
  return `بازی ${persianNumber(date.getUTCDate())} ${MONTHS[date.getUTCMonth()]} ${persianNumber(date.getUTCFullYear())}`;
}

/** Display fallback for old records saved before the name field existed. */
export function displayGameName(name: unknown, createdAt: unknown): string {
  return normalizeGameName(name) ?? defaultGameName(typeof createdAt === "string" ? createdAt : "");
}
