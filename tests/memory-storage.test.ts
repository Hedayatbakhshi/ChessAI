import { expect, test } from "bun:test";
import { AnalysisConflictError } from "../src/storage/analysisRecord";
import { MemoryAnalysisStore } from "../src/storage/memoryStorage";
import type { StoredGameAnalysis } from "../src/shared/types";

const ID = "11111111-1111-4111-8111-111111111111";

function record(createdAt: string, marker = "a"): StoredGameAnalysis {
  return { gameId: ID, createdAt, marker } as unknown as StoredGameAnalysis;
}

test("save then get returns the stored record", async () => {
  const store = new MemoryAnalysisStore();
  await store.save(record("2026-01-01T00:00:00.000Z"));

  expect((await store.get(ID))?.gameId).toBe(ID);
  expect(await store.get("22222222-2222-4222-8222-222222222222")).toBeNull();
});

test("reads and writes are isolated from caller mutation", async () => {
  const store = new MemoryAnalysisStore();
  const input = record("2026-01-01T00:00:00.000Z", "original");
  await store.save(input);

  (input as unknown as { marker: string }).marker = "mutated";
  const first = (await store.get(ID)) as unknown as { marker: string };
  expect(first.marker).toBe("original");
  first.marker = "mutated-again";

  expect(((await store.get(ID)) as unknown as { marker: string }).marker).toBe("original");
});

test("an older result cannot overwrite a newer one", async () => {
  const store = new MemoryAnalysisStore();
  await store.save(record("2026-02-01T00:00:00.000Z", "newer"));

  let caught: unknown;
  try {
    await store.save(record("2026-01-01T00:00:00.000Z", "older"));
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeInstanceOf(AnalysisConflictError);
  expect(((await store.get(ID)) as unknown as { marker: string }).marker).toBe("newer");
});

test("delete and clear report what they removed", async () => {
  const store = new MemoryAnalysisStore();
  await store.save(record("2026-01-01T00:00:00.000Z"));

  expect(await store.delete(ID)).toBe(true);
  expect(await store.delete(ID)).toBe(false);

  await store.save(record("2026-01-01T00:00:00.000Z"));
  await store.clear();
  expect(await store.get(ID)).toBeNull();
});
