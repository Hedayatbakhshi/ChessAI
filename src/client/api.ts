/**
 * The single place the UI is allowed to talk to a backend.
 *
 * Today the implementation is `fetch` against the local Bun server. The Tauri
 * migration replaces only the `ApiClient` implementation (an IPC `invoke` that
 * resolves to the same JSON) — `web/app.ts` keeps calling the same named
 * methods and keeps its existing `Response`-based error handling.
 *
 * Rule: no `fetch("/api/...")` anywhere outside this module.
 */
export interface ApiClient {
  request(path: string, init?: RequestInit): Promise<Response>;
}

export type AnalyzeBody = {
  positionCommand: string;
  fen: string;
  movetime: number;
};

export type GameAnalysisStartBody = {
  pgn: string;
  gameId: string | null;
  mode: string;
};

export type PlayStartBody = {
  fen: string;
  moves: string[];
  level: string | number;
  /** Clock-aware search budget in milliseconds (bounded server-side). */
  safetyMs?: number;
};

const fetchClient: ApiClient = {
  request(path: string, init?: RequestInit): Promise<Response> {
    return fetch(path, init);
  },
};

let client: ApiClient = fetchClient;

/** Swap the transport (Tauri IPC, tests, offline stub). */
export function setApiClient(next: ApiClient): void {
  client = next;
}

export function getApiClient(): ApiClient {
  return client;
}

function jsonPost(body: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

const gamePath = (id: string): string => `/api/games/${encodeURIComponent(id)}`;

export const api = {
  /** Escape hatch for the few places that build their own path/method. */
  request(path: string, init?: RequestInit): Promise<Response> {
    return client.request(path, init);
  },

  status(): Promise<Response> {
    return client.request("/api/status");
  },

  analyze(body: AnalyzeBody, signal?: AbortSignal): Promise<Response> {
    return client.request("/api/analyze", { ...jsonPost(body), signal });
  },

  wakeLockStatus(): Promise<Response> {
    return client.request("/api/wake-lock/status");
  },

  setWakeLock(active: boolean): Promise<Response> {
    return client.request(`/api/wake-lock/${active ? "acquire" : "release"}`, {
      method: "POST",
    });
  },

  gameAnalysisStatus(): Promise<Response> {
    return client.request("/api/game-analysis/status");
  },

  startGameAnalysis(body: GameAnalysisStartBody): Promise<Response> {
    return client.request("/api/game-analysis/start", jsonPost(body));
  },

  stopGameAnalysis(): Promise<Response> {
    return client.request("/api/game-analysis/stop", { method: "POST" });
  },

  cachedGameAnalysis(gameId: string, mode: string): Promise<Response> {
    return client.request(`${gamePath(gameId)}/analysis?mode=${encodeURIComponent(mode)}`);
  },

  listGames(): Promise<Response> {
    return client.request("/api/games");
  },

  getGame(id: string): Promise<Response> {
    return client.request(gamePath(id));
  },

  renameGame(id: string, name: string): Promise<Response> {
    return client.request(gamePath(id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
  },

  deleteGame(id: string): Promise<Response> {
    return client.request(gamePath(id), { method: "DELETE" });
  },

  exportPgn(id: string): Promise<Response> {
    return client.request(`${gamePath(id)}/pgn`);
  },

  importPgn(pgn: string): Promise<Response> {
    return client.request("/api/pgn/import", jsonPost({ pgn }));
  },

  playStart(body: PlayStartBody): Promise<Response> {
    return client.request("/api/play/start", jsonPost(body));
  },

  playStatus(): Promise<Response> {
    return client.request("/api/play/status");
  },

  playStop(): Promise<Response> {
    return client.request("/api/play/stop", { method: "POST" });
  },

  playExit(): Promise<Response> {
    return client.request("/api/play/exit", { method: "POST" });
  },
};
