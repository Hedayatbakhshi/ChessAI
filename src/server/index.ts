import { join, normalize, sep } from "node:path";
import {
  AnalysisQueueFullError,
  AnalysisService,
  AnalysisServiceClosedError,
} from "./analysisService";
import { GameAnalysisService } from "./gameAnalysisService";
import { findEngine } from "../engine/enginePath";
import { settingsForMode, settingsKey } from "../classification/config";
import {
  AnalysisMismatchError,
  analysisMismatchReason,
  AnalysisStore as FileAnalysisStore,
  DEFAULT_ANALYSIS_DIR,
} from "../storage/analysisStore";
import type { AnalysisMismatchReason } from "../storage/analysisStore";
import {
  DEFAULT_GAMES_DIR,
  GameStore,
  gameSignature,
} from "../storage/gameStore";
import type { SaveGameInput } from "../storage/gameStore";
import {
  PgnValidationError,
  parsePgn,
  payloadFromGame,
  payloadFromPgn,
  sameMoves,
  validateResult,
} from "../storage/pgn";
import type { MoveRecord } from "../chess/types";
import { defaultGameName, normalizeGameName } from "../shared/gameName";
import { isPlayLevel } from "../shared/playStrength";
import { normalizeSavedClock } from "../shared/clock";
import { InvalidUciInputError } from "../shared/uciInput";
import { normalizePlayerColor } from "../shared/orientation";
import { termuxWakeLock } from "./wakeLock";
import { PlayService } from "./playService";

const HOST = process.env.HOST ?? "127.0.0.1";
const PORT = Number(process.env.PORT ?? 8787);
const WEB_ROOT = join(import.meta.dir, "..", "..", "web");

// The Bun server owns engine discovery; the service itself is filesystem-free.
const analysis = new AnalysisService(undefined, findEngine);
const games = new GameStore(DEFAULT_GAMES_DIR);
const gameAnalysis = new GameAnalysisService(
  analysis,
  new FileAnalysisStore(DEFAULT_ANALYSIS_DIR),
);
// A result computed while the game was being edited/deleted must never replace
// the analysis of the newer version. The guard reads GameStore at save time.
gameAnalysis.setGameVerifier(async (gameId, signature) => {
  const record = await games.get(gameId);
  return !!record && gameSignature(record) === signature;
});
/** Uses the single shared AnalysisService engine; no second process. */
const play = new PlayService(analysis);

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    if (!body || typeof body !== "object") throw new Error("bad body");
    return body;
  } catch {
    throw new PgnValidationError("درخواست ارسالشده نامعتبر است.");
  }
}

function fail(error: unknown): Response {
  if (error instanceof AnalysisQueueFullError) {
    return json({ ok: false, error: error.message }, 429);
  }
  if (error instanceof AnalysisServiceClosedError) {
    return json({ ok: false, error: error.message }, 503);
  }
  if (error instanceof InvalidUciInputError) {
    return json({ ok: false, error: error.message }, 422);
  }
  const message =
    error instanceof PgnValidationError
      ? error.message
      : "خطای داخلی سرور محلی.";
  return json({ ok: false, error: message }, 400);
}

function errorMessageForApi(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** A mismatch is a read-only status; it never deletes the stored analysis. */
function mismatchResponse(
  error: AnalysisMismatchError,
  storedMode?: string,
): Response {
  const reason: AnalysisMismatchReason = error.reason;
  return json(
    {
      ok: false,
      code: "analysis_mismatch",
      reason,
      ...(reason === "settings" && storedMode ? { storedMode } : {}),
      error: error.message,
    },
    409,
  );
}

function gameIdFrom(pathname: string): string | null {
  const match = pathname.match(
    /^\/api\/games\/([^/]+)(?:\/(?:pgn|analysis))?$/,
  );
  return match?.[1] ?? null;
}

async function serveStatic(pathname: string): Promise<Response> {
  const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const filePath = normalize(join(WEB_ROOT, relative));

  if (filePath !== WEB_ROOT && !filePath.startsWith(`${WEB_ROOT}${sep}`)) {
    return new Response("Forbidden", { status: 403 });
  }

  const file = Bun.file(filePath);
  if (!(await file.exists())) {
    return new Response("Not found", { status: 404 });
  }

  const dot = filePath.lastIndexOf(".");
  const ext = dot >= 0 ? filePath.slice(dot) : "";
  return new Response(await file.arrayBuffer(), {
    headers: {
      "Content-Type": MIME[ext] ?? "application/octet-stream",
      "Cache-Control": "no-cache",
    },
  });
}

/** Shared validation for creating and updating saved games. */
function parseSavedGameInput(body: Record<string, unknown>):
  | { ok: true; input: SaveGameInput }
  | { ok: false; error: string; status: number } {
  try {
    const parsed = parsePgn(body.pgn);
    const payload = payloadFromGame(
      parsed,
      {
        white: body.white,
        black: body.black,
        result: validateResult(body.result),
        event: body.event,
        site: body.site,
        date: body.date,
      },
      true,
    );
    const clock = normalizeSavedClock(body.clock);
    const sentMoves = Array.isArray(body.moves)
      ? (body.moves as MoveRecord[])
      : payload.moves;
    if (!sameMoves(sentMoves, payload.moves)) {
      return { ok: false, error: "حرکات ارسالشده با PGN مطابقت ندارند.", status: 400 };
    }
    const input: SaveGameInput = {
      white: payload.white,
      black: payload.black,
      result: payload.result,
      fen: payload.fen,
      startFen: payload.startFen,
      moves: payload.moves,
      pgn: payload.pgn,
      headers: payload.headers,
      // Display/clock/play settings are not chess content: signature ignores them.
      playerColor: normalizePlayerColor(body.playerColor),
      ...(body.boardOrientation === "w" || body.boardOrientation === "b"
        ? { boardOrientation: body.boardOrientation }
        : {}),
      ...(clock ? { clock } : {}),
    };
    const name = normalizeGameName(body.name);
    if (name) input.name = name;
    if (body.playMode === "pvp" || body.playMode === "ai") {
      input.playMode = body.playMode;
    }
    if (body.playHumanColor === "w" || body.playHumanColor === "b") {
      input.playHumanColor = body.playHumanColor;
    }
    if (isPlayLevel(body.playPlayerLevel)) input.playPlayerLevel = body.playPlayerLevel;
    if (isPlayLevel(body.playOpponentLevel)) {
      input.playOpponentLevel = body.playOpponentLevel;
    }
    return { ok: true, input };
  } catch (error) {
    return { ok: false, error: errorMessageForApi(error), status: 400 };
  }
}

const server = Bun.serve({
  hostname: HOST,
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === "/api/status" && req.method === "GET") {
      return json(await analysis.status());
    }

    if (url.pathname === "/api/wake-lock/status" && req.method === "GET") {
      return json({ ok: true, wakeLock: termuxWakeLock.status() });
    }

    if (url.pathname === "/api/wake-lock/acquire" && req.method === "POST") {
      return json(termuxWakeLock.acquire());
    }

    if (url.pathname === "/api/wake-lock/release" && req.method === "POST") {
      return json(termuxWakeLock.release());
    }

    if (url.pathname === "/api/play/start" && req.method === "POST") {
      try {
        const body = await readJson(req);
        const level = body.level;
        if (!isPlayLevel(level)) {
          return json({ ok: false, error: "سطح قدرت نامعتبر است." }, 400);
        }
        // Only one engine may search at a time. Stop the normal analysis;
        // saved games and settings are not touched by this.
        await analysis.stop();
        const safetyMs =
          typeof body.safetyMs === "number" && Number.isFinite(body.safetyMs)
            ? Math.max(500, Math.min(10_000, Math.round(body.safetyMs)))
            : undefined;
        const started = await play.start({
          fen: typeof body.fen === "string" ? body.fen : "",
          moves: Array.isArray(body.moves) ? (body.moves as string[]) : [],
          level,
          ...(safetyMs !== undefined ? { safetyMs } : {}),
        });
        return json(started.ok ? { ok: true, ...started } : started, started.ok ? 200 : 400);
      } catch (error) {
        return fail(error);
      }
    }

    if (url.pathname === "/api/play/status" && req.method === "GET") {
      return json({ ok: true, progress: play.getStatus() });
    }

    if (url.pathname === "/api/play/stop" && req.method === "POST") {
      const stopped = await play.stop();
      return json({ ok: true, stopped });
    }

    if (url.pathname === "/api/play/exit" && req.method === "POST") {
      await play.close();
      return json({ ok: true, closed: true });
    }

    if (url.pathname === "/api/game-analysis/settings" && req.method === "GET") {
      try {
        return json({
          ok: true,
          settings: settingsForMode(url.searchParams.get("mode")),
          engineVersion: await analysis.engineVersion(),
        });
      } catch (error) {
        return json(
          { ok: false, error: errorMessageForApi(error) },
          503,
        );
      }
    }

    if (url.pathname === "/api/game-analysis/start" && req.method === "POST") {
      try {
        const body = await readJson(req);
        const gameId = typeof body.gameId === "string" ? body.gameId : null;
        let pgn = body.pgn;
        let signature: string | undefined;
        if (gameId) {
          const record = await games.get(gameId);
          if (!record) return json({ ok: false, error: "بازی یافت نشد." }, 404);
          // The server never trusts a client PGN for a saved game.
          pgn = record.pgn;
          signature = gameSignature(record);
        }
        if (typeof pgn !== "string") {
          throw new PgnValidationError("PGN ارسالشده نامعتبر است.");
        }

        const started = await gameAnalysis.start({
          pgn,
          gameId,
          gameSignature: signature,
          mode: body.mode,
        });
        if (!started.ok) return json(started, 400);
        return json({ ok: true, ...started });
      } catch (error) {
        return fail(error);
      }
    }

    if (url.pathname === "/api/game-analysis/status" && req.method === "GET") {
      return json({ ok: true, progress: gameAnalysis.status() });
    }

    if (url.pathname === "/api/game-analysis/stop" && req.method === "POST") {
      const stopped = await gameAnalysis.stop();
      return json({ ok: true, stopped });
    }

    if (url.pathname === "/api/game-analysis/result" && req.method === "GET") {
      const gameId = url.searchParams.get("gameId");
      if (!gameId) {
        return json({ ok: true, result: gameAnalysis.status().result });
      }
      try {
        const record = await games.get(gameId);
        if (!record) return json({ ok: false, error: "بازی یافت نشد." }, 404);
        const mode = url.searchParams.get("mode");
        const result = await gameAnalysis.loadForGame(
          gameId,
          gameSignature(record),
          mode ? settingsForMode(mode) : undefined,
        );
        return json({ ok: true, result, cached: true });
      } catch (error) {
        if (error instanceof AnalysisMismatchError) return mismatchResponse(error);
        return json(
          { ok: false, error: errorMessageForApi(error) },
          409,
        );
      }
    }

    if (url.pathname === "/api/games" && req.method === "GET") {
      return json({ ok: true, games: await games.list() });
    }

    if (url.pathname === "/api/games" && req.method === "POST") {
      try {
        const parsedInput = parseSavedGameInput(await readJson(req));
        if (!parsedInput.ok) {
          return json({ ok: false, error: parsedInput.error }, parsedInput.status);
        }
        if (!parsedInput.input.name) {
          parsedInput.input.name = defaultGameName(new Date().toISOString());
        }
        const saved = await games.save(parsedInput.input);
        if (!saved.ok) {
          return json(
            {
              ok: false,
              error: "این بازی قبلاً ذخیره شده است. از ذخیره مجدد تکراری جلوگیری شد.",
              existingId: saved.existingId,
            },
            409,
          );
        }
        return json({ ok: true, game: saved.game }, 201);
      } catch (error) {
        return fail(error);
      }
    }

    if (url.pathname === "/api/pgn/import" && req.method === "POST") {
      try {
        const body = await readJson(req);
        return json({ ok: true, payload: payloadFromPgn(body.pgn) });
      } catch (error) {
        return fail(error);
      }
    }

    const gameId = gameIdFrom(url.pathname);
    if (gameId) {
      const wantsPgn = url.pathname.endsWith("/pgn");
      const wantsAnalysis = url.pathname.endsWith("/analysis");

      if (wantsAnalysis && req.method === "GET") {
        try {
          const record = await games.get(gameId);
          if (!record) return json({ ok: false, error: "بازی یافت نشد." }, 404);
          const stored = await gameAnalysis.store.get(gameId);
          if (!stored) {
            return json({ ok: false, error: "تحلیل ذخیرهای یافت نشد." }, 404);
          }
          const mode = url.searchParams.get("mode");
          const settings = mode ? settingsForMode(mode) : stored.settings;
          const version = await analysis.engineVersion();
          const reason = analysisMismatchReason(
            stored,
            gameSignature(record),
            settings,
            version,
          );
          if (reason) {
            return mismatchResponse(
              new AnalysisMismatchError(reason),
              stored.settings.mode,
            );
          }
          return json({ ok: true, result: stored, cached: true });
        } catch (error) {
          return json(
            { ok: false, error: errorMessageForApi(error) },
            503,
          );
        }
      }

      if (wantsPgn && req.method === "GET") {
        const record = await games.get(gameId);
        if (!record) return json({ ok: false, error: "بازی یافت نشد." }, 404);
        return new Response(record.pgn, {
          headers: {
            "Content-Type": "application/x-chess-pgn; charset=utf-8",
            "Content-Disposition": `attachment; filename="game-${gameId.slice(0, 8)}.pgn"`,
            "Cache-Control": "no-store",
          },
        });
      }

      if (!wantsPgn && req.method === "GET") {
        const record = await games.get(gameId);
        if (!record) return json({ ok: false, error: "بازی یافت نشد." }, 404);
        return json({ ok: true, game: record });
      }

      if (!wantsPgn && !wantsAnalysis && req.method === "PATCH") {
        try {
          const body = await readJson(req);
          const expectedUpdatedAt =
            typeof body.expectedUpdatedAt === "string"
              ? body.expectedUpdatedAt
              : undefined;
          const renamed = expectedUpdatedAt
            ? await games.rename(gameId, body.name, { expectedUpdatedAt })
            : await games.rename(gameId, body.name);
          if (!renamed.ok) {
            if (renamed.reason === "conflict") {
              return json(
                { ok: false, code: "game_conflict", error: "بازی توسط درخواست دیگری تغییر کرد." },
                409,
              );
            }
            return json(
              {
                ok: false,
                error:
                  renamed.reason === "invalid-name"
                    ? "نام بازی نامعتبر یا بیش از حد طولانی است."
                    : "بازی یافت نشد.",
              },
              renamed.reason === "invalid-name" ? 400 : 404,
            );
          }
          return json({ ok: true, game: renamed.game, unchanged: renamed.unchanged });
        } catch (error) {
          return fail(error);
        }
      }

      if (!wantsPgn && !wantsAnalysis && req.method === "PUT") {
        try {
          const body = await readJson(req);
          const parsedInput = parseSavedGameInput(body);
          if (!parsedInput.ok) {
            return json({ ok: false, error: parsedInput.error }, parsedInput.status);
          }
          // Name preservation happens inside GameStore's lock, not from a
          // read here, so a racing PATCH cannot be silently overwritten.
          const expectedUpdatedAt =
            typeof body.expectedUpdatedAt === "string"
              ? body.expectedUpdatedAt
              : undefined;
          const updated = expectedUpdatedAt
            ? await games.update(gameId, parsedInput.input, { expectedUpdatedAt })
            : await games.update(gameId, parsedInput.input);
          if (!updated.ok) {
            if (updated.reason === "conflict") {
              return json(
                { ok: false, code: "game_conflict", error: "بازی توسط درخواست دیگری تغییر کرد." },
                409,
              );
            }
            return json({ ok: false, error: "بازی یافت نشد." }, 404);
          }
          return json({ ok: true, game: updated.game, unchanged: updated.unchanged });
        } catch (error) {
          return fail(error);
        }
      }

      if (!wantsPgn && !wantsAnalysis && req.method === "DELETE") {
        // Cancel in-memory work first so a running job cannot write its result
        // after the record and its analysis have been removed.
        await gameAnalysis.clear(gameId);
        const deleted = await games.delete(gameId);
        if (!deleted) return json({ ok: false, error: "بازی یافت نشد." }, 404);
        await gameAnalysis.store.delete(gameId);
        return json({ ok: true, deleted: true });
      }

      return json({ ok: false, error: "روش درخواست مجاز نیست." }, 405);
    }

    if (url.pathname === "/api/stop" && req.method === "POST") {
      await analysis.stop();
      return json({ ok: true, stopped: true });
    }

    if (url.pathname === "/api/analyze" && req.method === "POST") {
      try {
        const body = (await req.json()) as Record<string, unknown>;
        const result = await analysis.analyze({
          positionCommand: typeof body.positionCommand === "string" ? body.positionCommand : undefined,
          fen: typeof body.fen === "string" ? body.fen : undefined,
          moves: Array.isArray(body.moves) ? (body.moves as string[]) : undefined,
          movetime: body.movetime,
        });
        return json(result);
      } catch (error) {
        if (error instanceof AnalysisQueueFullError) {
          return json({ ok: false, error: error.message }, 429);
        }
        if (
          error instanceof AnalysisServiceClosedError ||
          error instanceof InvalidUciInputError
        ) {
          return json({ ok: false, error: error.message }, error instanceof InvalidUciInputError ? 422 : 503);
        }
        return json(
          { ok: false, error: error instanceof Error ? error.message : String(error) },
          503,
        );
      }
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ ok: false, error: "Unknown API endpoint" }, 404);
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405 });
    }

    return serveStatic(url.pathname);
  },
});

console.log(`ChessCraftix running at http://${HOST}:${server.port}`);
console.log(`Engine: ${(await analysis.status()).engine?.path ?? "not found"}`);
console.log(`Saved games: ${DEFAULT_GAMES_DIR}`);

async function shutdown(): Promise<void> {
  termuxWakeLock.release();
  await play.close();
  await analysis.close();
  server.stop();
  process.exit(0);
}
process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
