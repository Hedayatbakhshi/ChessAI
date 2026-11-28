/**
 * Explicit session states for analysis / review / play. Kept pure so the
 * identity rules can be tested without a DOM or a live server.
 */
export type GameSession = {
  activeGameId: string | null; // reviewed saved game
  playGameId: string | null; // game currently being continued
  playEnabled: boolean;
};

export const EMPTY_SESSION: GameSession = {
  activeGameId: null,
  playGameId: null,
  playEnabled: false,
};

/** Saved-game target: play continuation wins over review identity. */
export function saveTargetId(session: GameSession): string | null {
  return session.playEnabled ? session.playGameId : session.activeGameId;
}

export function saveRequest(session: GameSession): {
  method: "POST" | "PUT";
  url: string;
} {
  const id = saveTargetId(session);
  return id
    ? { method: "PUT", url: `/api/games/${encodeURIComponent(id)}` }
    : { method: "POST", url: "/api/games" };
}

export function enterReview(session: GameSession, id: string): GameSession {
  return { activeGameId: id, playGameId: null, playEnabled: false };
}

export function exitReview(session: GameSession): GameSession {
  return { ...session, activeGameId: null };
}

export function enterPlay(session: GameSession): GameSession {
  return { activeGameId: null, playGameId: null, playEnabled: true };
}

export function resumeGame(session: GameSession, id: string): GameSession {
  return { activeGameId: null, playGameId: id, playEnabled: true };
}

export function exitPlay(session: GameSession): GameSession {
  return { ...EMPTY_SESSION };
}
