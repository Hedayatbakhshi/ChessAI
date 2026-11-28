/** Bounded stderr ring buffer for a long-lived engine process. */

export const STDERR_MAX_LINES = 40;
export const STDERR_MAX_LINE_LENGTH = 512;

/** Keeps only the newest, bounded lines so RAM stays constant over time. */
export function pushStderrLine(
  lines: string[],
  raw: string,
  maxLines = STDERR_MAX_LINES,
  maxLength = STDERR_MAX_LINE_LENGTH,
): void {
  lines.push(raw.length > maxLength ? raw.slice(0, maxLength) : raw);
  if (lines.length > maxLines) lines.splice(0, lines.length - maxLines);
}
