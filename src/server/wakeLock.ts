/**
 * Optional Termux Wake Lock wrapper (phase 5).
 *
 * The CLI is discovered safely and never required. Every failure is reported
 * as data, so an absent tool or a rejected command cannot break analysis or
 * server startup. Only explicit acquire/release calls spawn a process.
 */
import { spawnSync } from "node:child_process";

export type WakeLockStatus = {
  available: boolean;
  held: boolean;
  detail: string;
};

export type WakeLockResult = WakeLockStatus & { ok: boolean };

export type CommandResult = { exitCode: number; stderr?: string };

export type WakeLockOptions = {
  /** Injectable for tests; defaults to Bun.which(). */
  lookup?: (command: string) => string | null | undefined;
  /** Injectable for tests; defaults to a short spawnSync call. */
  run?: (path: string) => CommandResult;
};

const LOCK_COMMAND = "termux-wake-lock";
const UNLOCK_COMMAND = "termux-wake-unlock";

function defaultLookup(command: string): string | null {
  try {
    return Bun.which(command) ?? null;
  } catch {
    return null;
  }
}

function defaultRun(path: string): CommandResult {
  const child = spawnSync(path, [], { encoding: "utf8", timeout: 5000 });
  return {
    exitCode: child.status ?? 1,
    stderr: child.stderr?.trim() || child.error?.message || "",
  };
}

/**
 * Creates an idempotent, dependency-free wake-lock controller. The module-level
 * instance used by the server is constructed with the real environment.
 */
export function createTermuxWakeLock(
  options: WakeLockOptions = {},
): WakeLockStatus & {
  status(): WakeLockStatus;
  acquire(): WakeLockResult;
  release(): WakeLockResult;
} {
  const lookup = options.lookup ?? defaultLookup;
  const run = options.run ?? defaultRun;

  let lockPath: string | null = null;
  let unlockPath: string | null = null;
  try {
    lockPath = lookup(LOCK_COMMAND) ?? null;
    unlockPath = lookup(UNLOCK_COMMAND) ?? null;
  } catch {
    lockPath = null;
    unlockPath = null;
  }

  const available = Boolean(lockPath && unlockPath);
  let held = false;
  let detail = available
    ? "قفل بیداری صفحه در دسترس است و فقط هنگام تحلیل بازی فعال میشود."
    : "قفل بیداری صفحه در این دستگاه در دسترس نیست؛ برنامه بدون آن کار میکند.";

  const status = (): WakeLockStatus => ({ available, held, detail });

  return {
    status,
    acquire(): WakeLockResult {
      if (!available || !lockPath) {
        return { ...status(), ok: true };
      }
      if (held) return { ...status(), ok: true };
      try {
        const result = run(lockPath);
        if (result.exitCode !== 0) {
          detail = `فعالسازی قفل بیداری ناموفق بود: ${result.stderr || "خطای نامشخص"}`;
          return { ...status(), ok: true };
        }
        held = true;
        detail = "قفل بیداری صفحه فعال است.";
        return { ...status(), ok: true };
      } catch (error) {
        detail = `فعالسازی قفل بیداری ناموفق بود: ${error instanceof Error ? error.message : String(error)}`;
        return { ...status(), ok: true };
      }
    },
    release(): WakeLockResult {
      if (!held) return { ...status(), ok: true };
      if (!unlockPath) {
        held = false;
        detail = "قفل بیداری آزاد شد (دستور آزادسازی موجود نبود).";
        return { ...status(), ok: true };
      }
      try {
        const result = run(unlockPath);
        held = false;
        detail =
          result.exitCode === 0
            ? "قفل بیداری صفحه آزاد شد."
            : `آزادسازی قفل بیداری ناموفق بود: ${result.stderr || "خطای نامشخص"}`;
      } catch (error) {
        held = false;
        detail = `آزادسازی قفل بیداری ناموفق بود: ${error instanceof Error ? error.message : String(error)}`;
      }
      return { ...status(), ok: true };
    },
  };
}

export const termuxWakeLock = createTermuxWakeLock();
