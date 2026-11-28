import { expect, test } from "bun:test";
import { createTermuxWakeLock, type CommandResult } from "../src/server/wakeLock";

test("tool available: status reports it, acquire holds, release clears", () => {
  const calls: string[] = [];
  const lock = createTermuxWakeLock({
    lookup: (command) => `/usr/bin/${command}`,
    run: (path) => {
      calls.push(path);
      return { exitCode: 0 } satisfies CommandResult;
    },
  });

  expect(lock.status().available).toBe(true);
  expect(lock.status().held).toBe(false);
  const acquired = lock.acquire();
  expect(acquired.ok).toBe(true);
  expect(acquired.held).toBe(true);
  // Idempotent: a second acquire does not spawn the command again.
  lock.acquire();
  expect(calls.filter((p) => p.endsWith("termux-wake-lock")).length).toBe(1);

  const released = lock.release();
  expect(released.ok).toBe(true);
  expect(released.held).toBe(false);
  expect(calls).toContain("/usr/bin/termux-wake-unlock");
  // Idempotent release does nothing extra.
  lock.release();
  expect(calls.filter((p) => p.endsWith("termux-wake-unlock")).length).toBe(1);
});

test("tool unavailable: acquire/release are safe no-ops", () => {
  const calls: string[] = [];
  const lock = createTermuxWakeLock({
    lookup: () => null,
    run: (path) => {
      calls.push(path);
      return { exitCode: 0 };
    },
  });

  expect(lock.status().available).toBe(false);
  expect(lock.status().held).toBe(false);
  const acquired = lock.acquire();
  expect(acquired.ok).toBe(true);
  expect(acquired.held).toBe(false);
  expect(lock.release().held).toBe(false);
  expect(calls.length).toBe(0);
});

test("command failure is reported as data and never throws", () => {
  const lock = createTermuxWakeLock({
    lookup: (command) => `/usr/bin/${command}`,
    run: () => ({ exitCode: 1, stderr: "permission denied" }),
  });

  const acquired = lock.acquire();
  expect(acquired.ok).toBe(true);
  expect(acquired.held).toBe(false);
  expect(acquired.detail).toContain("permission denied");
});

test("a thrown runner does not break acquire or release", () => {
  const lock = createTermuxWakeLock({
    lookup: (command) => `/usr/bin/${command}`,
    run: () => {
      throw new Error("spawn exploded");
    },
  });

  expect(lock.acquire().ok).toBe(true);
  expect(lock.acquire().held).toBe(false);
  // Release is safe to call even when nothing was acquired.
  expect(lock.release().ok).toBe(true);
  expect(lock.release().held).toBe(false);
});

test("a lookup that throws degrades to unavailable without throwing", () => {
  const lock = createTermuxWakeLock({
    lookup: () => {
      throw new Error("no PATH");
    },
  });
  expect(lock.status().available).toBe(false);
  expect(lock.acquire().ok).toBe(true);
  expect(lock.acquire().held).toBe(false);
});
