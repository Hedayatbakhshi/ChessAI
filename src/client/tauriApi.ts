import type { ApiClient } from "./api";
import type { TauriBridge } from "./tauriBridge";
import { TauriGameStore, TauriAnalysisStore } from "../storage/tauriGameStorage";
import { AnalysisService } from "../server/analysisService";
import { GameAnalysisService } from "../server/gameAnalysisService";
import { PlayService } from "../server/playService";
import { UciEngine } from "../engine/UciEngine";
import { createTauriEngineTransport } from "../engine/tauriEngineTransport";
import { settingsForMode } from "../classification/config";
import { parsePgn, payloadFromPgn, payloadFromGame, sameMoves, validateResult, PgnValidationError } from "../storage/pgn";
import { normalizeSavedClock } from "../shared/clock";
import { normalizePlayerColor } from "../shared/orientation";
import { defaultGameName, normalizeGameName } from "../shared/gameName";
import { isPlayLevel } from "../shared/playStrength";
import { AnalysisMismatchError, analysisMismatchReason } from "../storage/analysisRecord";
import type { SaveGameInput } from "../storage/gameStore";
import type { MoveRecord } from "../chess/types";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}

function errorText(error: unknown): string { return error instanceof Error ? error.message : String(error); }

async function bodyOf(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch { /* translated below */ }
  throw new PgnValidationError("درخواست ارسالشده نامعتبر است.");
}

function savedInput(body: Record<string, unknown>): SaveGameInput {
  const game = parsePgn(body.pgn);
  const payload = payloadFromGame(game, {
    white: body.white, black: body.black, result: validateResult(body.result),
    event: body.event, site: body.site, date: body.date,
  }, true);
  const moves = Array.isArray(body.moves) ? body.moves as MoveRecord[] : payload.moves;
  if (!sameMoves(moves, payload.moves)) throw new PgnValidationError("حرکات ارسالشده با PGN مطابقت ندارند.");
  const clock = normalizeSavedClock(body.clock);
  const result: SaveGameInput = {
    white: payload.white, black: payload.black, result: payload.result,
    fen: payload.fen, startFen: payload.startFen, moves: payload.moves,
    pgn: payload.pgn, headers: payload.headers,
    playerColor: normalizePlayerColor(body.playerColor),
    ...(body.boardOrientation === "w" || body.boardOrientation === "b" ? { boardOrientation: body.boardOrientation } : {}),
    ...(clock ? { clock } : {}),
  };
  const name = normalizeGameName(body.name);
  if (name) result.name = name;
  if (body.playMode === "pvp" || body.playMode === "ai") result.playMode = body.playMode;
  if (body.playHumanColor === "w" || body.playHumanColor === "b") result.playHumanColor = body.playHumanColor;
  if (isPlayLevel(body.playPlayerLevel)) result.playPlayerLevel = body.playPlayerLevel;
  if (isPlayLevel(body.playOpponentLevel)) result.playOpponentLevel = body.playOpponentLevel;
  return result;
}

/** Installs the same API contract used by the Bun server, backed by app-local services. */
export function createTauriApiClient(bridge: TauriBridge): ApiClient {
  let enginePath: string | null = null;
  let wakeSentinel: { release(): Promise<void>; released: boolean; addEventListener?(type: "release", listener: () => void): void } | null = null;
  const ready = bridge.invoke<string | null>("engine_location").then((path) => {
    enginePath = path;
  }).catch(() => { enginePath = null; });
  const games = new TauriGameStore(bridge);
  const analysisStore = new TauriAnalysisStore(bridge);
  const analysis = new AnalysisService((path) => new UciEngine(path, (p, handlers) => createTauriEngineTransport(p, handlers, bridge)), () => enginePath ? { path: enginePath, source: "android-bundle" } : null);
  const gameAnalysis = new GameAnalysisService(analysis, analysisStore);
  gameAnalysis.setGameVerifier(async (id, signature) => (await games.get(id))?.signature === signature);
  const play = new PlayService(analysis);

  return {
    async request(path, init = {}) {
      await ready;
      const request = new Request(new URL(path, "http://app.local"), init);
      const url = new URL(request.url);
      const method = request.method.toUpperCase();
      const route = url.pathname;
      try {
        if (route === "/api/status" && method === "GET") return json(await analysis.status());
        if (route === "/api/wake-lock/status" && method === "GET") {
          const available = "wakeLock" in navigator;
          return json({ ok: true, wakeLock: { available, held: Boolean(wakeSentinel && !wakeSentinel.released), detail: available ? "قفل بیداری Android آماده است." : "این دستگاه قفل بیداری صفحه را پشتیبانی نمی‌کند." } });
        }
        if (route === "/api/wake-lock/acquire" && method === "POST") {
          const manager = (navigator as Navigator & { wakeLock?: { request(kind: "screen"): Promise<{ release(): Promise<void>; released: boolean; addEventListener?(type: "release", listener: () => void): void }> } }).wakeLock;
          if (!manager) return json({ ok: true, wakeLock: { available: false, held: false, detail: "قفل بیداری در دسترس نیست؛ تحلیل ادامه دارد." } });
          try {
            wakeSentinel = await manager.request("screen");
            wakeSentinel.addEventListener?.("release", () => { wakeSentinel = null; });
            return json({ ok: true, wakeLock: { available: true, held: true, detail: "قفل بیداری Android فعال است." } });
          } catch (error) {
            return json({ ok: true, wakeLock: { available: true, held: false, detail: `قفل بیداری فعال نشد: ${errorText(error)}` } });
          }
        }
        if (route === "/api/wake-lock/release" && method === "POST") {
          if (wakeSentinel && !wakeSentinel.released) await wakeSentinel.release();
          wakeSentinel = null;
          return json({ ok: true, wakeLock: { available: "wakeLock" in navigator, held: false, detail: "قفل بیداری آزاد شد." } });
        }
        if (route === "/api/analyze" && method === "POST") {
          const b = await bodyOf(request);
          return json(await analysis.analyze({ positionCommand: typeof b.positionCommand === "string" ? b.positionCommand : undefined, fen: typeof b.fen === "string" ? b.fen : undefined, moves: Array.isArray(b.moves) ? b.moves as string[] : undefined, movetime: b.movetime }));
        }
        if (route === "/api/stop" && method === "POST") { await analysis.stop(); return json({ ok: true, stopped: true }); }
        if (route === "/api/game-analysis/settings" && method === "GET") return json({ ok: true, settings: settingsForMode(url.searchParams.get("mode")), engineVersion: await analysis.engineVersion() });
        if (route === "/api/game-analysis/status" && method === "GET") return json({ ok: true, progress: gameAnalysis.status() });
        if (route === "/api/game-analysis/start" && method === "POST") {
          const b = await bodyOf(request); const id = typeof b.gameId === "string" ? b.gameId : null;
          const record = id ? await games.get(id) : null;
          if (id && !record) return json({ ok: false, error: "بازی یافت نشد." }, 404);
          const pgn = record?.pgn ?? b.pgn;
          if (typeof pgn !== "string") throw new PgnValidationError("PGN ارسالشده نامعتبر است.");
          const started = await gameAnalysis.start({ pgn, gameId: id, gameSignature: record?.signature, mode: b.mode });
          return json(started.ok ? { ok: true, ...started } : started, started.ok ? 200 : 400);
        }
        if (route === "/api/game-analysis/stop" && method === "POST") return json({ ok: true, stopped: await gameAnalysis.stop() });
        if (route === "/api/game-analysis/result" && method === "GET") {
          const id = url.searchParams.get("gameId");
          if (!id) return json({ ok: true, result: gameAnalysis.status().result });
          const record = await games.get(id); if (!record) return json({ ok: false, error: "بازی یافت نشد." }, 404);
          const requestedMode = url.searchParams.get("mode");
          return json({ ok: true, result: await gameAnalysis.loadForGame(id, record.signature, requestedMode ? settingsForMode(requestedMode) : undefined), cached: true });
        }
        if (route === "/api/games" && method === "GET") return json({ ok: true, games: await games.list() });
        if (route === "/api/games" && method === "POST") {
          const input = savedInput(await bodyOf(request));
          if (!input.name) input.name = defaultGameName(new Date().toISOString());
          const saved = await games.save(input);
          if (!saved.ok) return json({ ok: false, error: "این بازی قبلاً ذخیره شده است.", existingId: saved.existingId }, 409);
          return json({ ok: true, game: saved.game }, 201);
        }
        if (route === "/api/pgn/import" && method === "POST") { const b = await bodyOf(request); return json({ ok: true, payload: payloadFromPgn(b.pgn) }); }
        const match = route.match(/^\/api\/games\/([^/]+)(?:\/(pgn|analysis))?$/);
        if (match) {
          const id = decodeURIComponent(match[1]!); const suffix = match[2];
          const game = await games.get(id);
          if (method === "GET" && suffix === "pgn") {
            if (!game) return json({ ok: false, error: "بازی یافت نشد." }, 404);
            return new Response(game.pgn, { headers: { "Content-Type": "application/x-chess-pgn; charset=utf-8", "Content-Disposition": `attachment; filename="game-${id.slice(0, 8)}.pgn"` } });
          }
          if (method === "GET" && suffix === "analysis") {
            if (!game) return json({ ok: false, error: "بازی یافت نشد." }, 404);
            const stored = await analysisStore.get(id); if (!stored) return json({ ok: false, error: "تحلیل ذخیرهشده یافت نشد." }, 404);
            const requestedMode = url.searchParams.get("mode");
            const settings = requestedMode ? settingsForMode(requestedMode) : stored.settings;
            const mismatch = analysisMismatchReason(stored, game.signature, settings, await analysis.engineVersion());
            if (mismatch) return json({ ok: false, code: "analysis_mismatch", reason: mismatch, error: new AnalysisMismatchError(mismatch).message }, 409);
            return json({ ok: true, result: stored, cached: true });
          }
          if (method === "GET") return game ? json({ ok: true, game }) : json({ ok: false, error: "بازی یافت نشد." }, 404);
          if (method === "PATCH") {
            const b = await bodyOf(request); const renamed = await games.rename(id, b.name, { expectedUpdatedAt: typeof b.expectedUpdatedAt === "string" ? b.expectedUpdatedAt : undefined });
            if (!renamed.ok) return json({ ok: false, code: renamed.reason === "conflict" ? "game_conflict" : undefined, error: renamed.reason === "invalid-name" ? "نام بازی نامعتبر است." : "بازی یافت نشد." }, renamed.reason === "conflict" ? 409 : renamed.reason === "invalid-name" ? 400 : 404);
            return json({ ok: true, game: renamed.game, unchanged: renamed.unchanged });
          }
          if (method === "PUT") {
            const b = await bodyOf(request); const updated = await games.update(id, savedInput(b), { expectedUpdatedAt: typeof b.expectedUpdatedAt === "string" ? b.expectedUpdatedAt : undefined });
            if (!updated.ok) return json({ ok: false, code: updated.reason === "conflict" ? "game_conflict" : undefined, error: "بازی یافت نشد." }, updated.reason === "conflict" ? 409 : 404);
            return json({ ok: true, game: updated.game, unchanged: updated.unchanged });
          }
          if (method === "DELETE") {
            await gameAnalysis.clear(id); const deleted = await games.delete(id); await analysisStore.delete(id);
            return deleted ? json({ ok: true, deleted: true }) : json({ ok: false, error: "بازی یافت نشد." }, 404);
          }
          return json({ ok: false, error: "روش درخواست مجاز نیست." }, 405);
        }
        if (route === "/api/play/start" && method === "POST") {
          const b = await bodyOf(request); if (!isPlayLevel(b.level)) return json({ ok: false, error: "سطح قدرت نامعتبر است." }, 400);
          await analysis.stop(); const started = await play.start({ fen: typeof b.fen === "string" ? b.fen : "", moves: Array.isArray(b.moves) ? b.moves as string[] : [], level: b.level });
          return json(started.ok ? { ok: true, ...started } : started, started.ok ? 200 : 400);
        }
        if (route === "/api/play/status" && method === "GET") return json({ ok: true, progress: play.getStatus() });
        if (route === "/api/play/stop" && method === "POST") return json({ ok: true, stopped: await play.stop() });
        if (route === "/api/play/exit" && method === "POST") { await play.close(); return json({ ok: true, closed: true }); }
        return json({ ok: false, error: "Unknown API endpoint" }, 404);
      } catch (error) {
        const status = error instanceof AnalysisMismatchError ? 409 : error instanceof PgnValidationError ? 400 : 503;
        return json({ ok: false, error: errorText(error), ...(error instanceof AnalysisMismatchError ? { code: "analysis_mismatch", reason: error.reason } : {}) }, status);
      }
    },
  };
}
