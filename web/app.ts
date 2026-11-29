import {
  Chess,
  ChessGame,
  uciToDescriptor,
} from "../src/chess/browser";
import type { BoardPiece, BoardState, GameSnapshot, Side } from "../src/chess/browser";
import {
  applyMoveClock,
  clockFromSaved,
  clockToSaved,
  clockView,
  CLOCK_PRESETS_SECONDS,
  createClock,
  createClockForSide,
  defaultSavedClock,
  flagClock,
  formatClock,
  normalizeClockConfig,
  normalizeSavedClock,
  pauseClock,
  resumeClock,
  resumeSavedClockForPlay,
  type ClockConfig,
  type ClockState,
} from "../src/shared/clock";
import { analysisArrowMoves } from "../src/shared/analysisArrows";
import { api, setApiClient } from "../src/client/api";
import { tauriBridgeFromWindow } from "../src/client/tauriBridge";
import { createTauriApiClient } from "../src/client/tauriApi";
import {
  enterPlay as enterPlayState,
  enterReview as enterReviewState,
  exitPlay as exitPlayState,
  exitReview as exitReviewState,
  resumeGame,
  saveRequest,
  saveTargetId,
  type GameSession,
} from "../src/shared/gameSession";
import { displayGameName } from "../src/shared/gameName";
import {
  focusAdvice,
  focusColorLabel,
  focusScoreText,
  focusVerdict,
  focusValue,
  isTargetMistake,
  type FocusVerdict,
} from "../src/shared/focusColor";
import {
  PLAY_LEVELS,
  isPlayLevel,
  shouldShowPlayArrows,
  type PlayLevel,
} from "../src/shared/playStrength";
import {
  boardOrientationFromRecord,
  coordinateFor,
  normalizePlayerColor,
  orderedSquares,
  squareCenter,
} from "../src/shared/orientation";
import type {
  AnalysisMode,
  AnalysisProgress,
  GameAnalysisResult,
  MoveAnalysis,
  MoveQuality,
  PgnPayload,
  SavedClockSettings,
  SavedGameRecord,
  SavedGameSummary,
  WhiteScore,
} from "../src/shared/types";
import { navigationDisabled } from "../src/shared/navigation";
import { grainClass, isLightSquare } from "./boardPattern";

// A packaged Tauri app has no Bun server. Install its app-local API before
// the startup requests at the end of this module are issued.
const tauriBridge = tauriBridgeFromWindow();
if (tauriBridge) {
  setApiClient(createTauriApiClient(tauriBridge));
}

type Score = { kind: "cp" | "mate"; value: number };
type AnalysisLine = {
  multipv: number;
  depth: number;
  score: Score;
  pv: string[];
  raw: string;
};
type AnalysisOk = {
  ok: true;
  fen: string | null;
  bestmove: string | null;
  depth: number;
  lines: AnalysisLine[];
  enginePath: string;
  elapsedMs: number;
};
type AnalysisError = { ok: false; error: string };
type AnalysisState = AnalysisOk | AnalysisError | null;

const game = new ChessGame();

const el = <T extends HTMLElement = HTMLElement>(id: string): T =>
  document.getElementById(id) as T;

const boardEl = el<HTMLDivElement>("board");
const boardColumn = el<HTMLElement>("board-column");
const statusEl = el<HTMLDivElement>("status");
const engineBadge = el<HTMLDivElement>("engine-badge");
const btnMenu = el<HTMLButtonElement>("btn-menu");
const appMenu = el<HTMLElement>("app-menu");
const blackPlayer = el<HTMLDivElement>("player-black");
const whitePlayer = el<HTMLDivElement>("player-white");
const moveListEl = el<HTMLDivElement>("move-list");
const analysisBody = el<HTMLDivElement>("analysis-body");
const evalWhite = el<HTMLDivElement>("eval-white");
const evalLabel = el<HTMLDivElement>("eval-label");
const previewBar = el<HTMLDivElement>("preview-bar");
const previewText = el<HTMLSpanElement>("preview-text");
const promotionModal = el<HTMLDivElement>("promotion-modal");
const reviewBar = el<HTMLDivElement>("review-bar");
const reviewInfo = el<HTMLSpanElement>("review-info");
const reviewFirst = el<HTMLButtonElement>("review-first");
const reviewPrev = el<HTMLButtonElement>("review-prev");
const reviewNext = el<HTMLButtonElement>("review-next");
const reviewLast = el<HTMLButtonElement>("review-last");
const savedList = el<HTMLDivElement>("saved-list");
const savedCount = el<HTMLSpanElement>("saved-count");
const savedMessage = el<HTMLDivElement>("saved-message");
const saveModal = el<HTMLDivElement>("save-modal");
const btnSaveBoard = el<HTMLButtonElement>("btn-save-board");
const saveName = el<HTMLInputElement>("save-name");
const renameModal = el<HTMLDivElement>("rename-modal");
const renameInput = el<HTMLInputElement>("rename-input");
const btnRenameConfirm = el<HTMLButtonElement>("btn-rename-confirm");
const btnRenameCancel = el<HTMLButtonElement>("btn-rename-cancel");
const saveWhite = el<HTMLInputElement>("save-white");
const saveBlack = el<HTMLInputElement>("save-black");
const saveResult = el<HTMLSelectElement>("save-result");
const confirmModal = el<HTMLDivElement>("confirm-modal");
const confirmText = el<HTMLParagraphElement>("confirm-text");
const pgnFile = el<HTMLInputElement>("pgn-file");
const newGameModal = el<HTMLDivElement>("new-game-modal");
const settingPlayerColor = el<HTMLSelectElement>("setting-player-color");
const settingTargetColor = el<HTMLSelectElement>("setting-target-color");
const settingBoardSkin = el<HTMLSelectElement>("setting-board-skin");
const boardSkinPreview = el<HTMLDivElement>("board-skin-preview");
const targetFocusBadge = el<HTMLDivElement>("target-focus-badge");
const newGameTime = el<HTMLSelectElement>("new-game-time");
const newGameCustom = el<HTMLInputElement>("new-game-custom");
const newGameWhiteLevel = el<HTMLSelectElement>("new-game-white-level");
const newGameBlackLevel = el<HTMLSelectElement>("new-game-black-level");
const customTimeField = el<HTMLLabelElement>("custom-time-field");
const newGameIncrement = el<HTMLInputElement>("new-game-increment");
const timeControlSummary = el<HTMLParagraphElement>("time-control-summary");
const btnClock = el<HTMLButtonElement>("btn-clock");
const clockIcon = el<HTMLSpanElement>("clock-icon");
const clockAction = el<HTMLElement>("clock-action");
const settingWakeLock = el<HTMLInputElement>("setting-wake-lock");
if (tauriBridge) {
  const wakeLockLabel = settingWakeLock.closest("label")?.querySelector("span");
  if (wakeLockLabel) wakeLockLabel.textContent = "روشن ماندن صفحه هنگام تحلیل بازی";
}
const wakeLockStatus = el<HTMLDivElement>("wake-lock-status");
const settingPlayEnabled = el<HTMLInputElement>("setting-play-enabled");
const settingPlayMode = el<HTMLSelectElement>("setting-play-mode");
const playHumanColorField = el<HTMLLabelElement>("play-human-color-field");
const playPlayerLevelLabel = el<HTMLElement>("play-player-level-label");
const playOpponentLevelLabel = el<HTMLElement>("play-opponent-level-label");
const settingPlayHumanColor = el<HTMLSelectElement>("setting-play-human-color");
const settingPlayPlayerLevel = el<HTMLSelectElement>("setting-play-player-level");
const settingPlayOpponentLevel = el<HTMLSelectElement>("setting-play-opponent-level");
const playStatusEl = el<HTMLDivElement>("play-status");
const btnPlayStop = el<HTMLButtonElement>("btn-play-stop");
const gameAnalysisModeSelect = el<HTMLSelectElement>("game-analysis-mode");
const gameAnalysisStart = el<HTMLButtonElement>("btn-game-analysis-start");
const gameAnalysisStop = el<HTMLButtonElement>("btn-game-analysis-stop");
const gameAnalysisProgressBox = el<HTMLDivElement>("game-analysis-progress");
const gameAnalysisProgressBar = el<HTMLDivElement>("game-analysis-progress-bar");
const gameAnalysisProgressText = el<HTMLSpanElement>("game-analysis-progress-text");
const gameAnalysisMessage = el<HTMLDivElement>("game-analysis-message");
const gameAnalysisSummary = el<HTMLDivElement>("game-analysis-summary");
const gameAnalysisCurrent = el<HTMLDivElement>("game-analysis-current");
const gameAnalysisMoves = el<HTMLDivElement>("game-analysis-moves");

let selected: string | null = null;
let targets: string[] = [];
let analysis: AnalysisState = null;
let analyzing = false;
let showArrows = true;
let showAnalysis = true;
let showHistory = true;
let previewFen: string | null = null;
let previewPv: string[] = [];
let previewTitle = "";
let requestSeq = 0;
let analysisController: AbortController | null = null;
let promotionTarget: { from: string; to: string } | null = null;
let savedGames: SavedGameSummary[] = [];
let activeGameId: string | null = null;

type ReviewReturn = {
  pgn: string;
  color: Side;
  savedClock: SavedClockSettings;
  paused: boolean;
  winner: Side | null;
  white: string;
  black: string;
  result: string;
};
/** Analysis-page state captured before a saved game is opened for review. */
let reviewReturn: ReviewReturn | null = null;
let pendingDeleteId: string | null = null;
let busySave = false;
let busyImport = false;

const GAME_ANALYSIS_MODE_KEY = "chessai.gameAnalysisMode";
function storedGameAnalysisMode(): AnalysisMode {
  try {
    return localStorage.getItem(GAME_ANALYSIS_MODE_KEY) === "deep" ? "deep" : "fast";
  } catch {
    return "fast";
  }
}

const PLAYER_COLOR_KEY = "chessai.playerColor";
function storedPlayerColor(): Side {
  try {
    return normalizePlayerColor(localStorage.getItem(PLAYER_COLOR_KEY));
  } catch {
    return "w";
  }
}
/** Preferred colour for new games; the active game may use its saved colour. */
let preferredPlayerColor: Side = storedPlayerColor();
let playerColor: Side = preferredPlayerColor;
/** Per-game display orientation, restored from the record; never global. */
let savedBoardOrientation: Side | null = null;

function applyBoardOrientation(): void {
  const orientation =
    activeGameId && savedBoardOrientation ? savedBoardOrientation : playerColor;
  boardColumn.classList.toggle("flipped", orientation === "b");
  settingPlayerColor.value = orientation;
}

const TARGET_COLOR_KEY = "chessai.targetColor";
/** Analysis focus, independent of board orientation; defaults to player colour. */
function storedTargetColor(fallback: Side): Side {
  try {
    const raw = localStorage.getItem(TARGET_COLOR_KEY);
    return raw === "w" || raw === "b" ? raw : fallback;
  } catch {
    return fallback;
  }
}
let targetColor: Side = storedTargetColor(preferredPlayerColor);

const BOARD_SKIN_KEY = "chessai.boardSkin";
type BoardSkin = "classic" | "wooden" | "legacy";
const BOARD_SKINS: readonly BoardSkin[] = ["classic", "wooden", "legacy"];

function storedBoardSkin(): BoardSkin {
  try {
    const raw = localStorage.getItem(BOARD_SKIN_KEY);
    return BOARD_SKINS.includes(raw as BoardSkin) ? (raw as BoardSkin) : "classic";
  } catch {
    return "classic";
  }
}
let boardSkin: BoardSkin = storedBoardSkin();

function pieceSrc(color: Side, type: string): string {
  const folder = boardSkin === "legacy" ? "pieces" : `skins/${boardSkin}`;
  return `/assets/${folder}/${color}${type}.svg`;
}

const PLAY_ENABLED_KEY = "chessai.play.enabled";
const PLAY_PLAYER_LEVEL_KEY = "chessai.play.playerLevel";
const PLAY_OPPONENT_LEVEL_KEY = "chessai.play.opponentLevel";
const PLAY_HUMAN_COLOR_KEY = "chessai.play.humanColor";
const PLAY_MODE_KEY = "chessai.play.mode";

function storedPlayLevel(key: string, fallback: PlayLevel): PlayLevel {
  try {
    const raw = localStorage.getItem(key);
    if (raw === "max") return "max";
    const value = Number(raw);
    return isPlayLevel(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

let playEnabled = false;
let playGame: ChessGame | null = null;
/** Saved-game id when the active play session was resumed; used for PUT updates. */
let playGameId: string | null = null;

/**
 * Play view is only active when there is no game being reviewed. A stale
 * playEnabled/playGame pair must never take over a saved game opened from
 * history: that would lock navigation and replace the saved orientation.
 */
function isPlayView(): boolean {
  return playEnabled && playGame !== null && activeGameId === null;
}

function currentSession(): GameSession {
  return { activeGameId, playGameId, playEnabled };
}

function applySession(next: GameSession): void {
  activeGameId = next.activeGameId;
  playGameId = next.playGameId;
  playEnabled = next.playEnabled;
  settingPlayEnabled.checked = next.playEnabled;
}
/** Frozen clock snapshot of the resumed record, reused when nothing changed. */
let playResumeClock: SavedClockSettings | null = null;
let playResumeMoveCount = 0;
/** Display name of the record being viewed/resumed; reused on re-save. */
let currentSavedName: string | null = null;
let pendingRenameId: string | null = null;
let clockPausedBeforePlay = false;
let playPlayerLevel: PlayLevel = storedPlayLevel(PLAY_PLAYER_LEVEL_KEY, 400);
let playOpponentLevel: PlayLevel = storedPlayLevel(PLAY_OPPONENT_LEVEL_KEY, 400);

function storedPlayHumanColor(): Side {
  try {
    const raw = localStorage.getItem(PLAY_HUMAN_COLOR_KEY);
    return raw === "b" ? "b" : "w";
  } catch {
    return "w";
  }
}
let playHumanColor: Side = storedPlayHumanColor();

type PlayMode = "pvp" | "ai";
function storedPlayMode(): PlayMode {
  try {
    return localStorage.getItem(PLAY_MODE_KEY) === "pvp" ? "pvp" : "ai";
  } catch {
    return "ai";
  }
}
let playMode: PlayMode = storedPlayMode();

function updatePlayModeUi(): void {
  settingPlayMode.value = playMode;
  playHumanColorField.hidden = playMode === "pvp";
  settingPlayHumanColor.hidden = playMode === "pvp";
  playPlayerLevelLabel.textContent =
    playMode === "pvp"
      ? "قدرت مهره سفید (سطح هدف تقریبی)"
      : "قدرت بازیکن (سطح هدف تقریبی)";
  playOpponentLevelLabel.textContent =
    playMode === "pvp"
      ? "قدرت مهره سیاه (سطح هدف تقریبی)"
      : "قدرت حریف (سطح هدف تقریبی)";
}
let playBusy = false;
let playPolling = false;
let playTimer: number | null = null;
let playSeq = 0;
let playAutoApply = false;
let playArrows: string[] = [];
let playMessage = "";

function persistPlayLevel(key: string, value: PlayLevel): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Optional preference: private browsing may block storage.
  }
}

function persistPlayEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(PLAY_ENABLED_KEY, enabled ? "1" : "0");
  } catch {
    // Optional preference.
  }
}

function fillPlayLevelSelect(select: HTMLSelectElement, value: PlayLevel): void {
  select.innerHTML =
    [...PLAY_LEVELS].map((level) => `<option value="${level}">${westernDigits(level)}</option>`).join("") +
    `<option value="max">حداکثر قدرت Stockfish</option>`;
  select.value = String(value);
}

function fillNewGameLevelSelect(select: HTMLSelectElement): void {
  select.innerHTML =
    `<option value="current">حفظ تنظیم فعلی</option>` +
    [...PLAY_LEVELS].map((level) => `<option value="${level}">${westernDigits(level)}</option>`).join("") +
    `<option value="max">حداکثر قدرت Stockfish</option>`;
  select.value = "current";
}

function applyNewGameStrengths(humanColor: Side): void {
  const whiteValue = newGameWhiteLevel.value;
  const blackValue = newGameBlackLevel.value;
  const chosenLevel = (value: string): PlayLevel | null =>
    value === "current" ? null : value === "max" ? "max" : Number(value);
  const whiteLevel = chosenLevel(whiteValue);
  const blackLevel = chosenLevel(blackValue);

  if (playMode === "ai") {
    playHumanColor = humanColor;
    try {
      localStorage.setItem(PLAY_HUMAN_COLOR_KEY, playHumanColor);
    } catch {
      // Optional preference.
    }
  }
  for (const [side, level] of [["w", whiteLevel], ["b", blackLevel]] as const) {
    if (level === null) continue;
    const isHuman = playMode === "ai" && side === playHumanColor;
    if (playMode === "pvp" ? side === "w" : isHuman) {
      playPlayerLevel = level;
      persistPlayLevel(PLAY_PLAYER_LEVEL_KEY, level);
    } else {
      playOpponentLevel = level;
      persistPlayLevel(PLAY_OPPONENT_LEVEL_KEY, level);
    }
  }
  settingPlayHumanColor.value = playHumanColor;
  settingPlayPlayerLevel.value = String(playPlayerLevel);
  settingPlayOpponentLevel.value = String(playOpponentLevel);
}

function playLevelForTurn(): PlayLevel {
  const turn = playGame?.snapshot().turn ?? "w";
  if (playMode === "pvp") {
    return turn === "w" ? playPlayerLevel : playOpponentLevel;
  }
  return turn === playHumanColor ? playPlayerLevel : playOpponentLevel;
}

function persistTargetColor(color: Side): void {
  try {
    localStorage.setItem(TARGET_COLOR_KEY, color);
  } catch {
    // Private browsing may block storage; the in-memory choice still works.
  }
}

const CLOCK_CONFIG_KEY = "chessai.clockConfig";
const WAKE_LOCK_KEY = "chessai.wakeLock";

function storedClockConfig(): ClockConfig {
  try {
    return normalizeClockConfig(JSON.parse(localStorage.getItem(CLOCK_CONFIG_KEY) ?? "null"));
  } catch {
    return normalizeClockConfig(null);
  }
}

function storedWakeLockEnabled(): boolean {
  try {
    return localStorage.getItem(WAKE_LOCK_KEY) === "1";
  } catch {
    return false;
  }
}

function persistClockConfig(config: ClockConfig): void {
  try {
    localStorage.setItem(CLOCK_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Private browsing may block localStorage; the in-memory choice still works.
  }
}

function persistWakeLockEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(WAKE_LOCK_KEY, enabled ? "1" : "0");
  } catch {
    // Optional feature: failure must never affect the app.
  }
}

let preferredClockConfig: ClockConfig = storedClockConfig();
let clock: ClockState = createClock(preferredClockConfig, Date.now());
let clockPausedByUser = false;
let clockWinner: Side | null = null;
let clockTimer: number | null = null;
let wakeLockEnabled = storedWakeLockEnabled();
let wakeLockHeld = false;
let wakeLockDetail = "در حال بررسی…";

const EMPTY_GAME_ANALYSIS_PROGRESS: AnalysisProgress = {
  jobId: null,
  active: false,
  processed: 0,
  total: 0,
  cancelled: false,
  done: false,
  saved: false,
  error: null,
  result: null,
};
let gameAnalysisMode: AnalysisMode = storedGameAnalysisMode();
let busyGameAnalysis = false;
let gameAnalysisProgress: AnalysisProgress = { ...EMPTY_GAME_ANALYSIS_PROGRESS };
let gameAnalysisResult: GameAnalysisResult | null = null;
let gameAnalysisTimer: number | null = null;
let gameAnalysisPolling = false;
/** Invalidates in-flight cached-analysis fetches when the active game changes. */
let cachedAnalysisSeq = 0;

const FILES = "abcdefgh";
const PIECE_LABELS: Record<string, string> = {
  wp: "سرباز سفید", wn: "اسب سفید", wb: "فیل سفید", wr: "رخ سفید", wq: "وزیر سفید", wk: "شاه سفید",
  bp: "سرباز سیاه", bn: "اسب سیاه", bb: "فیل سیاه", br: "رخ سیاه", bq: "وزیر سیاه", bk: "شاه سیاه",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    if (char === '"') return "&quot;";
    return "&#39;";
  });
}

function westernDigits(value: string | number): string {
  return String(value).replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => {
    return String(digit.charCodeAt(0) % 16);
  });
}

function formatSavedDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function currentNames(): { white: string; black: string } {
  const active = savedGames.find((item) => item.id === activeGameId);
  return {
    white: active?.white || saveWhite.value.trim() || "سفید",
    black: active?.black || saveBlack.value.trim() || "سیاه",
  };
}

function reviewText(snapshot: GameSnapshot): string {
  const active = savedGames.find((item) => item.id === activeGameId);
  const ply = snapshot.cursor;
  const move = ply > 0 ? snapshot.moves[ply - 1] : null;
  const moveLabel = move
    ? `${westernDigits(Math.ceil(ply / 2))}${ply % 2 === 1 ? "." : "..."} ${move.san}`
    : "ابتدای بازی";
  const prefix = active
    ? `بازبینی: ${active.white} – ${active.black} · ${active.result}`
    : "بازبینی PGN";
  return `${prefix} · ${moveLabel} · حرکت ${westernDigits(ply)} از ${westernDigits(snapshot.moves.length)}`;
}

function showSavedMessage(text: string, isError = false): void {
  savedMessage.textContent = text;
  savedMessage.classList.toggle("error", isError);
  savedMessage.hidden = false;
}

async function apiErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error ?? "خطای نامشخص سرور محلی.";
  } catch {
    return "خطای نامشخص سرور محلی.";
  }
}

function sideName(side: "w" | "b"): string {
  return side === "w" ? "سفید" : "سیاه";
}

const QUALITY_LABELS: Record<MoveQuality, string> = {
  brilliant: "درخشان",
  best: "بهترین",
  excellent: "عالی",
  good: "خوب",
  inaccuracy: "نادقیق",
  mistake: "اشتباه",
  blunder: "اشتباه بزرگ",
  "missed-win": "فرصت برد ازدسترفته",
  book: "تئوری",
  forced: "اجباری",
};

function qualityClass(quality: MoveQuality): string {
  return `q-${quality}`;
}

function whiteScoreText(score: WhiteScore): string {
  if (score.kind === "mate") {
    return score.value > 0
      ? `+M${Math.abs(score.value)}`
      : `-M${Math.abs(score.value)}`;
  }
  return `${score.value > 0 ? "+" : ""}${(score.value / 100).toFixed(2)}`;
}

function whiteScorePercent(score: WhiteScore): number {
  if (score.kind === "mate") return score.value > 0 ? 94 : 6;
  return Math.max(6, Math.min(94, 50 + score.value * 0.035));
}

function showGameAnalysisMessage(text: string, isError = false): void {
  gameAnalysisMessage.textContent = text;
  gameAnalysisMessage.classList.toggle("error", isError);
  gameAnalysisMessage.hidden = false;
}

function clearGameAnalysisMessage(): void {
  gameAnalysisMessage.hidden = true;
  gameAnalysisMessage.textContent = "";
}

function stopGameAnalysisPolling(): void {
  if (gameAnalysisTimer !== null) {
    window.clearInterval(gameAnalysisTimer);
    gameAnalysisTimer = null;
  }
  gameAnalysisPolling = false;
}

function resetGameAnalysis(stopActive = true): void {
  cachedAnalysisSeq++;
  if (stopActive && gameAnalysisProgress.active) void stopGameAnalysis();
  stopGameAnalysisPolling();
  gameAnalysisResult = null;
  gameAnalysisProgress = { ...EMPTY_GAME_ANALYSIS_PROGRESS };
  clearGameAnalysisMessage();
}

function findPiece(board: BoardState, square: string): BoardPiece | null {
  const file = FILES.indexOf(square[0] ?? "a");
  const rank = Number(square[1] ?? "1");
  return board[8 - rank]?.[file] ?? null;
}

function displayBoard(source: ChessGame = playEnabled && playGame ? playGame : game): BoardState {
  if (!previewFen) return source.getBoard();
  const temp = new Chess(previewFen);
  return temp.board().map((row) =>
    row.map((piece) =>
      piece
        ? { square: piece.square, type: piece.type as BoardPiece["type"], color: piece.color as "w" | "b" }
        : null,
    ),
  );
}

function displayFen(): string {
  return previewFen ?? (playEnabled && playGame ? playGame : game).getFen();
}

function uciToSan(fen: string, moves: string[]): string {
  try {
    const temp = new Chess(fen);
    const sans: string[] = [];
    for (const uci of moves) {
      const played = temp.move(uciToDescriptor(uci) as never);
      sans.push(played.san);
    }
    return sans.join(" ");
  } catch {
    return moves.join(" ");
  }
}

function scoreText(score: Score, sideToMove: "w" | "b"): { white: string; plain: string } {
  if (score.kind === "mate") {
    const whiteMate = sideToMove === "w" ? score.value : -score.value;
    return {
      white: whiteMate > 0 ? `+M${whiteMate}` : `-M${Math.abs(whiteMate)}`,
      plain: `M${score.value}`,
    };
  }
  const whiteCp = sideToMove === "w" ? score.value : -score.value;
  const sign = whiteCp > 0 ? "+" : "";
  return {
    white: `${sign}${(whiteCp / 100).toFixed(2)}`,
    plain: `${score.value > 0 ? "+" : ""}${(score.value / 100).toFixed(2)}`,
  };
}

function evalPercent(score: Score | undefined, sideToMove: "w" | "b"): number {
  if (!score) return 50;
  if (score.kind === "mate") {
    const whiteMate = sideToMove === "w" ? score.value : -score.value;
    return whiteMate > 0 ? 94 : 6;
  }
  const whiteCp = sideToMove === "w" ? score.value : -score.value;
  return Math.max(6, Math.min(94, 50 + whiteCp * 0.035));
}

function clearSelection(): void {
  selected = null;
  targets = [];
}

function exitPreview(): void {
  previewFen = null;
  previewPv = [];
  previewTitle = "";
}

function clockText(side: Side): string {
  const view = clockView(clock, Date.now());
  return westernDigits(formatClock(side === "w" ? view.whiteMs : view.blackMs));
}

/** Narrow DOM update for the 200ms tick; never re-renders the board or analysis. */
function updateClockLabels(): void {
  const view = clockView(clock, Date.now());
  document.querySelectorAll<HTMLElement>("[data-clock]").forEach((node) => {
    const side: Side = node.dataset.clock === "b" ? "b" : "w";
    const ms = side === "w" ? view.whiteMs : view.blackMs;
    node.textContent = westernDigits(formatClock(ms));
    node.classList.toggle("running", view.running && view.active === side);
    node.classList.toggle("low", ms <= 20_000 && ms > 0);
    node.classList.toggle("flagged", ms <= 0);
  });
}

function applyClockWinner(): void {
  if (!clock.winner) return;
  clockWinner = clock.winner;
  clockPausedByUser = true;
  saveResult.value = clockWinner === "w" ? "1-0" : "0-1";
}

/** A successful play-mode move switches the clock exactly once. */
function applyPlayClockForMove(mover: Side): void {
  clock = applyMoveClock(clock, mover, Date.now());
  applyClockWinner();
}

/** Clocks run only in a live, unpaused game at its current position. */
function shouldClockRun(snapshot: GameSnapshot): boolean {
  return (
    !clockWinner &&
    !activeGameId &&
    !previewFen &&
    !snapshot.isGameOver &&
    snapshot.cursor === snapshot.moves.length
  );
}

function syncClockActivity(snapshot: GameSnapshot): void {
  if (!shouldClockRun(snapshot) || clockPausedByUser) {
    if (clock.running) clock = pauseClock(clock, Date.now());
    return;
  }
  if (!clock.running) {
    clock = resumeClock(clock, Date.now());
    applyClockWinner();
  }
}

function flagCurrentClock(): void {
  clock = flagClock(clock, Date.now());
  applyClockWinner();
  renderAll();
}

function tickClock(): void {
  if (!clock.running || clock.deadlineAt === null) return;
  const view = clockView(clock, Date.now());
  updateClockLabels();
  if (view.active && (view.active === "w" ? view.whiteMs : view.blackMs) <= 0) {
    flagCurrentClock();
  }
}

/** 200ms label refresh only; the authoritative deadline lives in clock.ts. */
function startClockTicker(): void {
  if (clockTimer !== null) return;
  clockTimer = window.setInterval(tickClock, 200);
}

function selectedClockConfig(): ClockConfig {
  const preset = newGameTime.value;
  const minutes = preset === "custom" ? Number(newGameCustom.value) : Number(preset) / 60;
  return normalizeClockConfig({
    initialSeconds: minutes * 60,
    incrementSeconds: Number(newGameIncrement.value),
  });
}

function updateTimeControlUi(): void {
  customTimeField.hidden = newGameTime.value !== "custom";
  const config = selectedClockConfig();
  timeControlSummary.textContent = `${westernDigits(Math.round(config.initialSeconds / 60))} دقیقه + ${westernDigits(config.incrementSeconds)} ثانیه`;
}

type WakeLockView = { available: boolean; held: boolean; detail: string };

function renderWakeLockStatus(view?: WakeLockView | null): void {
  if (view) {
    wakeLockHeld = view.held;
    wakeLockDetail = view.detail;
  }
  settingWakeLock.checked = wakeLockEnabled;
  wakeLockStatus.textContent = wakeLockEnabled
    ? wakeLockDetail
    : `غیرفعال — ${wakeLockDetail}`;
  wakeLockStatus.className = `wake-lock-status${wakeLockHeld ? " active" : ""}`;
}

async function refreshWakeLockStatus(): Promise<void> {
  try {
    const response = await api.wakeLockStatus();
    const data = (await response.json()) as { ok: boolean; wakeLock?: WakeLockView };
    renderWakeLockStatus(data.wakeLock ?? null);
  } catch {
    wakeLockDetail = "وضعیت قفل بیداری در دسترس نیست؛ تحلیل بدون آن ادامه مییابد.";
    renderWakeLockStatus(null);
  }
}

/** Optional and fail-safe: a missing CLI or rejected command never throws. */
async function setWakeLock(active: boolean): Promise<void> {
  if (active && !wakeLockEnabled) return;
  try {
    const response = await api.setWakeLock(active);
    const data = (await response.json()) as { wakeLock?: WakeLockView };
    if (data.wakeLock) renderWakeLockStatus(data.wakeLock);
  } catch {
    // Optional feature: silently keep analysing without the OS wake lock.
  }
}

function renderPlayers(snapshot: GameSnapshot): void {
  const turn = snapshot.turn;
  const statusFor = (side: Side): string =>
    snapshot.isCheckmate && turn === side
      ? "کیش و مات"
      : snapshot.inCheck && turn === side
        ? "کیش"
        : "";

  const names = currentNames();
  blackPlayer.classList.toggle("active", turn === "b" && !previewFen);
  whitePlayer.classList.toggle("active", turn === "w" && !previewFen);
  blackPlayer.innerHTML = `
    <span class="avatar black-avatar">♟</span>
    <div class="player-info"><strong>${escapeHtml(westernDigits(names.black))}</strong><span class="player-time" data-clock="b" dir="ltr">${clockText("b")}</span></div>
    <span class="player-state">${statusFor("b")}</span>`;
  whitePlayer.innerHTML = `
    <span class="avatar white-avatar">♙</span>
    <div class="player-info"><strong>${escapeHtml(westernDigits(names.white))}</strong><span class="player-time" data-clock="w" dir="ltr">${clockText("w")}</span></div>
    <span class="player-state">${statusFor("w")}</span>`;
  updateClockLabels();
}

function renderStatus(snapshot: GameSnapshot): void {
  if (previewFen) {
    statusEl.textContent = `در حال مشاهده: ${previewTitle}`;
    statusEl.className = "status preview";
    return;
  }
  if (clockWinner) {
    statusEl.textContent = `پایان زمان — ${sideName(clockWinner)} برنده`;
    statusEl.className = "status timeout";
    return;
  }
  let text = `نوبت ${sideName(snapshot.turn)}`;
  if (snapshot.status === "check") text = `کیش — نوبت ${sideName(snapshot.turn)}`;
  else if (snapshot.status === "checkmate") text = `کیش و مات — ${sideName(snapshot.turn === "w" ? "b" : "w")} برنده`;
  else if (snapshot.status === "stalemate") text = "پات — تساوی";
  else if (snapshot.status === "draw") text = "تساوی";
  statusEl.textContent = text;
  statusEl.className = `status ${snapshot.status}`;
}

function renderBoard(snapshot: GameSnapshot, overlayArrows?: string): void {
  const board = displayBoard();
  const targetSquares = new Set(targets.map((move) => move.slice(2, 4)));
  const last = !previewFen && snapshot.currentMoveIndex >= 0 ? snapshot.moves[snapshot.currentMoveIndex] : null;
  const checkSquare = (() => {
    if (!snapshot.inCheck || previewFen) return null;
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const piece = board[r]?.[f];
        if (piece?.type === "k" && piece.color === snapshot.turn) return piece.square;
      }
    }
    return null;
  })();

  let html = "";
  // Ordered REAL squares; data-square always stays the chess square, never a
  // screen position, so touch handling and FEN remain orientation-independent.
  for (const square of orderedSquares(playerColor)) {
    const fileIndex = FILES.indexOf(square[0] ?? "a");
    const rank = Number(square[1] ?? "1");
    const piece = board[8 - rank]?.[fileIndex] ?? null;
    const classes = ["square", isLightSquare(fileIndex, rank) ? "light" : "dark", grainClass(fileIndex, rank)];
    if (selected === square) classes.push("selected");
    if (targetSquares.has(square)) classes.push("target");
    if (last && (last.from === square || last.to === square)) classes.push("last-move");
    if (checkSquare === square) classes.push("check");

    const labels = coordinateFor(square, playerColor);
    const coordinate = [
      labels.file ? `<span class="coord file">${labels.file}</span>` : "",
      labels.rank ? `<span class="coord rank">${labels.rank}</span>` : "",
    ].join("");

    html += `<div class="${classes.join(" ")}" data-square="${square}">
      ${piece ? `<img src="${pieceSrc(piece.color, piece.type)}" alt="${PIECE_LABELS[`${piece.color}${piece.type}`] ?? "مهره"}" draggable="false">` : ""}
      ${coordinate}
    </div>`;
  }

  boardEl.innerHTML = html + (overlayArrows ?? renderArrows(snapshot));
}

function renderArrows(snapshot: GameSnapshot): string {
  if (!showArrows || previewFen || !analysis?.ok) return "";

  // Only the current position's live MultiPV lines may produce arrows.
  const moves = analysisArrowMoves(
    analysis.lines,
    snapshot.fen,
    analysis.fen,
  );
  if (moves.length === 0) return "";

  const colors = ["#4ade80", "#facc15", "#60a5fa"];
  const offsets = [0, -12, 12];
  const defs = colors
    .map((color, i) => `<marker id="arrow-${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${color}" opacity="0.95"/></marker>`)
    .join("");

  const lines = moves
    .map((move, i) => {
      const from = squareCenter(move.slice(0, 2), playerColor);
      const to = squareCenter(move.slice(2, 4), playerColor);
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const length = Math.hypot(dx, dy) || 1;
      const offset = offsets[i] ?? 0;
      const ox = (-dy / length) * offset;
      const oy = (dx / length) * offset;
      return `<line x1="${from.x + ox}" y1="${from.y + oy}" x2="${to.x + ox}" y2="${to.y + oy}" stroke="${colors[i]}" stroke-width="12" stroke-linecap="round" opacity="0.9" marker-end="url(#arrow-${i})"/>`;
    })
    .join("");

  return `<svg class="arrows" viewBox="0 0 800 800" aria-hidden="true"><defs>${defs}</defs>${lines}</svg>`;
}

function moveMarker(ply: number): string {
  const analyzed = gameAnalysisResult?.moves[ply - 1];
  if (!analyzed) return "";
  return `<span class="move-marker ${qualityClass(analyzed.quality)}" title="${QUALITY_LABELS[analyzed.quality]}">●</span>`;
}

function renderMoveList(snapshot: GameSnapshot): void {
  const moves = snapshot.moves;
  if (moves.length === 0) {
    moveListEl.innerHTML = `<div class="empty">هنوز حرکتی ثبت نشده است.</div>`;
    return;
  }

  let html = "";
  for (let i = 0; i < moves.length; i += 2) {
    const white = moves[i];
    const black = moves[i + 1];
    html += `<div class="move-row">
      <span class="move-no">${westernDigits(i / 2 + 1)}.</span>
      ${white ? `<button class="move ${snapshot.cursor === i + 1 ? "current" : ""}" data-ply="${i + 1}">${moveMarker(i + 1)}${escapeHtml(white.san)}</button>` : "<span></span>"}
      ${black ? `<button class="move ${snapshot.cursor === i + 2 ? "current" : ""}" data-ply="${i + 2}">${moveMarker(i + 2)}${escapeHtml(black.san)}</button>` : "<span></span>"}
    </div>`;
  }
  moveListEl.innerHTML = html;
}

function renderEval(snapshot: GameSnapshot): void {
  const candidate =
    gameAnalysisResult && !previewFen && snapshot.cursor > 0
      ? gameAnalysisResult.moves[snapshot.cursor - 1]
      : undefined;
  // A stored analysis may belong to an older branch of the same game. Only
  // trust its evaluation when the position actually matches the board.
  const reviewed = candidate?.afterFen === snapshot.fen ? candidate : undefined;
  if (reviewed) {
    evalWhite.style.height = `${whiteScorePercent(reviewed.afterWhite)}%`;
    evalLabel.textContent = whiteScoreText(reviewed.afterWhite);
    return;
  }

  if (!analysis || !analysis.ok || analysis.lines.length === 0) {
    evalWhite.style.height = "50%";
    evalLabel.textContent = "—";
    return;
  }
  // Use the analysed position's side to move: during PV preview it differs
  // from the board currently displayed.
  const sideToMove = new Chess(analysis.fen ?? snapshot.fen).turn() as "w" | "b";
  const top = analysis.lines[0]!;
  const percent = evalPercent(top.score, sideToMove);
  evalWhite.style.height = `${percent}%`;
  evalLabel.textContent = scoreText(top.score, sideToMove).white;
}

function renderAnalysis(snapshot: GameSnapshot): void {
  renderEval(snapshot);
  if (!showAnalysis) return;

  if (analyzing) {
    analysisBody.innerHTML = `<div class="analyzing"><span class="spinner"></span> در حال تحلیل با Stockfish…</div>`;
    return;
  }
  if (!analysis) {
    analysisBody.innerHTML = `<div class="empty">برای شروع تحلیل، یک حرکت ثبت کنید.</div>`;
    return;
  }
  if (!analysis.ok) {
    analysisBody.innerHTML = `<div class="engine-error"><strong>خطای موتور</strong><p>${escapeHtml(analysis.error)}</p></div>`;
    return;
  }
  if (analysis.lines.length === 0) {
    analysisBody.innerHTML = `<div class="empty">پاسخی از موتور دریافت نشد.</div>`;
    return;
  }

  const baseFen = analysis.fen ?? game.getFen();
  const sideToMove = new Chess(baseFen).turn() as "w" | "b";
  const best = analysis.lines[0]!;
  const labels = ["بهترین حرکت", "پیشنهاد دوم", "پیشنهاد سوم"];
  const colors = ["green", "yellow", "blue"];
  const targetTurn = sideToMove === targetColor;
  const bestVerdict = focusVerdict(best.score, sideToMove, targetColor);

  const cards = analysis.lines
    .slice(0, 3)
    .map((line, index) => {
      const first = line.pv[0] ?? analysis.bestmove ?? "—";
      const san = uciToSan(baseFen, line.pv);
      const score = scoreText(line.score, sideToMove);
      const verdict = focusVerdict(line.score, sideToMove, targetColor);
      return `<button class="suggestion ${colors[index]}" data-pv="${line.pv.join(" ")}">
        <span class="rank-dot"></span>
        <span class="suggestion-main">
          <strong>${labels[index]}</strong>
          <span class="pv">${san || first}</span>
          <small>عمق ${line.depth}</small>
          <small class="focus-line">دید ${focusColorLabel(targetColor)}: ${escapeHtml(focusScoreText(line.score, sideToMove, targetColor))} · ${escapeHtml(focusAdvice(verdict))}</small>
        </span>
        <span class="score">${score.white}</span>
      </button>`;
    })
    .join("");

  analysisBody.innerHTML = `
    <div class="focus-note" data-target="${targetColor}">
      رنگ هدف: <strong>${focusColorLabel(targetColor)}</strong> ·
      ${targetTurn ? "نوبت رنگ هدف — پیشنهادها مستقیماً برای رنگ هدفاند" : "نوبت حریف — پیشنهادها حرکات حریفاند و دید رنگ هدف در نوار نشان داده میشود"}
      <span class="focus-verdict">${escapeHtml(focusAdvice(bestVerdict))}</span>
    </div>
    <div class="analysis-summary">
      <div><span class="label">ارزیابی</span><strong>${scoreText(best.score, sideToMove).white}</strong></div>
      <div><span class="label">دید هدف</span><strong>${escapeHtml(focusScoreText(best.score, sideToMove, targetColor))}</strong></div>
      <div><span class="label">برتری</span><strong>${best.score.kind === "mate" ? "مات" : best.score.value > 0 ? sideToMove : sideToMove === "w" ? "سیاه" : "سفید"}</strong></div>
      <div><span class="label">عمق</span><strong>${analysis.depth}</strong></div>
      <div><span class="label">زمان</span><strong>${analysis.elapsedMs}ms</strong></div>
    </div>
    <div class="best-line">بهترین: <strong>${uciToSan(baseFen, best.pv)}</strong></div>
    <div class="suggestions">${cards}</div>
    <div class="engine-path">${analysis.enginePath}</div>`;
}

function summaryCell(label: string, value: string): string {
  return `<div class="summary-cell"><span>${label}</span><strong>${value}</strong></div>`;
}

/** Narrow update for the 700ms poll; never rebuilds board/analysis/saved list. */
function renderGameAnalysisProgress(progress: AnalysisProgress): void {
  gameAnalysisStart.disabled =
    busyGameAnalysis || progress.active || game.getHistory().length === 0;
  gameAnalysisStop.disabled = !progress.active;
  gameAnalysisProgressBox.hidden = !progress.active;
  if (progress.active) {
    const percent = progress.total > 0 ? (progress.processed / progress.total) * 100 : 0;
    gameAnalysisProgressBar.style.width = `${percent}%`;
    gameAnalysisProgressText.textContent =
      `بررسی حرکت ${westernDigits(progress.processed)} از ${westernDigits(progress.total)}`;
  }
}

function renderGameAnalysis(snapshot: GameSnapshot): void {
  const progress = gameAnalysisProgress;
  renderGameAnalysisProgress(progress);

  if (progress.done && !progress.saved && progress.result?.gameId) {
    showGameAnalysisMessage(
      "تحلیل کامل شد، اما ذخیرهٔ نتیجه ناموفق بود؛ نتیجه فقط در حافظه است.",
      true,
    );
  } else if (progress.error) {
    showGameAnalysisMessage(progress.error, true);
  } else if (progress.cancelled && !gameAnalysisResult) {
    showGameAnalysisMessage("تحلیل متوقف شد و نتیجهای ذخیره نشد.", true);
  } else if (!gameAnalysisResult && !progress.active) {
    clearGameAnalysisMessage();
  }

  const result = gameAnalysisResult;
  if (!result) {
    gameAnalysisSummary.innerHTML = `<div class="saved-empty">هنوز تحلیلی برای این بازی وجود ندارد.</div>`;
    gameAnalysisCurrent.innerHTML = "";
    gameAnalysisMoves.innerHTML = "";
    return;
  }

  const s = result.summary;
  gameAnalysisSummary.innerHTML = [
    summaryCell("تحلیلشده", westernDigits(s.analyzedMoves)),
    summaryCell("بهترین/عالی", westernDigits(s.bestOrExcellent)),
    summaryCell("خوب", westernDigits(s.good)),
    summaryCell("نادقیق", westernDigits(s.inaccuracies)),
    summaryCell("اشتباه", westernDigits(s.mistakes)),
    summaryCell("اشتباه بزرگ", westernDigits(s.blunders)),
    summaryCell("فرصت برد", westernDigits(s.missedWins)),
    summaryCell("دقت سفید", `${westernDigits(s.accuracyWhite.toFixed(1))}%`),
    summaryCell("دقت سیاه", `${westernDigits(s.accuracyBlack.toFixed(1))}%`),
  ].join("");

  const analyzed = snapshot.cursor > 0 ? result.moves[snapshot.cursor - 1] : undefined;
  if (!analyzed) {
    gameAnalysisCurrent.innerHTML =
      `<div class="analysis-detail">برای دیدن جزئیات هر حرکت، از تاریخچه یا دکمههای بازبینی استفاده کنید.</div>`;
  } else {
    gameAnalysisCurrent.innerHTML = renderAnalyzedMove(analyzed);
  }

  gameAnalysisMoves.innerHTML = result.moves
    .map((item) => {
      const current = item.ply === snapshot.cursor ? "current" : "";
      const focused = item.color === targetColor ? "focus-target" : "";
      const mistake = isTargetMistake(item, targetColor) ? "focus-mistake" : "";
      return `<button type="button" class="analysis-move ${qualityClass(item.quality)} ${current} ${focused} ${mistake}"
        data-analysis-ply="${item.ply}" title="${QUALITY_LABELS[item.quality]}">${westernDigits(item.ply)}</button>`;
    })
    .join("");
}

/** Convert a stored White-perspective score back to a raw side-to-move score. */
function savedFocus(move: MoveAnalysis): {
  value: number;
  verdict: FocusVerdict;
  text: string;
} {
  const sideToMove = new Chess(move.afterFen).turn() as Side;
  const raw: Score = {
    kind: move.afterWhite.kind,
    value: move.afterWhite.value * (sideToMove === "w" ? 1 : -1),
  };
  return {
    value: focusValue(raw, sideToMove, targetColor),
    verdict: focusVerdict(raw, sideToMove, targetColor),
    text: focusScoreText(raw, sideToMove, targetColor),
  };
}

function renderAnalyzedMove(move: MoveAnalysis): string {
  const pv = move.bestPv.length > 0 ? move.bestPv : move.bestMove ? [move.bestMove] : [];
  const pvSan = pv.length > 0 ? uciToSan(move.beforeFen, pv) : "—";
  const bestText = move.bestMove
    ? uciToSan(move.beforeFen, [move.bestMove])
    : "—";
  const uncertain = move.uncertain ? " · موقت" : "";
  const isTarget = move.color === targetColor;
  const mistake = isTargetMistake(move, targetColor);
  const focus = savedFocus(move);
  return `<div class="analysis-detail${isTarget ? " focus-target" : ""}">
    <div class="detail-head">
      <strong dir="ltr">${westernDigits(move.moveNumber)}${move.color === "w" ? "." : "..."} ${escapeHtml(move.san)}</strong>
      <span class="${qualityClass(move.quality)}">${QUALITY_LABELS[move.quality]}${uncertain}</span>
      ${isTarget ? `<span class="focus-badge">رنگ هدف</span>` : ""}
    </div>
    <div>ارزیابی قبل: <strong dir="ltr">${whiteScoreText(move.beforeWhite)}</strong> · بعد: <strong dir="ltr">${whiteScoreText(move.afterWhite)}</strong></div>
    <div>افت برتری بازیکن: <strong dir="ltr">${westernDigits(move.cpLoss)}</strong> سانتیپاون · عمق ${westernDigits(move.depth)}</div>
    <div class="focus-line-detail">دید ${focusColorLabel(targetColor)}: <strong dir="ltr">${escapeHtml(focus.text)}</strong> · ${escapeHtml(focusAdvice(focus.verdict))}</div>
    ${mistake ? `<div class="focus-alternative">حرکت جایگزین Stockfish: <strong dir="ltr">${escapeHtml(bestText)}</strong> · ادامه: ${escapeHtml(pvSan)}</div>` : ""}
    <div>بهترین موتور: <strong dir="ltr">${escapeHtml(bestText)}</strong></div>
    <div class="pv-line">ادامه: ${escapeHtml(pvSan)}</div>
    <p>${escapeHtml(move.explanation)}</p>
    ${pv.length > 0 ? `<button type="button" data-analysis-pv="${pv.join(" ")}" data-analysis-fen="${move.beforeFen}">مشاهده ادامه پیشنهادی</button>` : ""}
  </div>`;
}

function renderToolbar(snapshot: GameSnapshot): void {
  const setPressed = (id: string, on: boolean) => {
    el<HTMLButtonElement>(id).setAttribute("aria-pressed", String(on));
    el<HTMLButtonElement>(id).classList.toggle("on", on);
  };
  // One computation for both button sets. The state is derived from the
  // current session, never from a previous render, so opening a saved game
  // cannot leave a stale "all disabled" state from play mode behind.
  const nav = navigationDisabled({
    cursor: snapshot.cursor,
    moveCount: snapshot.moves.length,
    inPreview: Boolean(previewFen),
    locked: isPlayView(),
  });
  el<HTMLButtonElement>("btn-start").disabled = nav.first;
  el<HTMLButtonElement>("btn-prev").disabled = nav.prev;
  el<HTMLButtonElement>("btn-next").disabled = nav.next;
  el<HTMLButtonElement>("btn-current").disabled = nav.last;
  reviewFirst.disabled = nav.first;
  reviewPrev.disabled = nav.prev;
  reviewNext.disabled = nav.next;
  reviewLast.disabled = nav.last;

  const clockFrozen =
    Boolean(activeGameId) ||
    Boolean(previewFen) ||
    Boolean(clockWinner) ||
    snapshot.isGameOver;
  const clockRunning = clock.running && !clockPausedByUser && !clockWinner && !clockFrozen;
  btnClock.disabled = clockFrozen;
  // Review/preview freezes the clock for a different reason than a user pause:
  // never offer "Resume" for a clock that is merely frozen by the current view.
  clockIcon.textContent = clockFrozen ? "⏸" : clockRunning ? "⏸" : "▶";
  clockAction.textContent = clockFrozen
    ? "غیرفعال"
    : clockRunning
      ? "توقف"
      : "ادامه";
  btnClock.setAttribute("aria-pressed", String(clockRunning));
  btnClock.classList.toggle("on", clockRunning);

  setPressed("btn-arrows", showArrows);
  setPressed("btn-analysis", showAnalysis);
  setPressed("btn-history", showHistory);
}

/** Review navigation: read-only, works for saved games and normal analysis alike. */
function reviewNavigate(action: "first" | "prev" | "next" | "last"): void {
  exitPreview();
  clearSelection();
  if (action === "first") game.goToPly(0);
  else if (action === "prev") game.undo();
  else if (action === "next") game.redo();
  else game.goToPly(game.getHistory().length);
  renderAll();
  void requestAnalysis();
}

function renderSavedList(): void {
  savedCount.textContent = `${westernDigits(savedGames.length)} بازی`;
  if (savedGames.length === 0) {
    savedList.innerHTML = `<div class="saved-empty">هنوز بازیای ذخیره نشده است.</div>`;
    return;
  }

  savedList.innerHTML = savedGames
    .map((item) => {
      const active = item.id === activeGameId;
      return `<article class="saved-item ${active ? "active" : ""}">
        <div class="saved-title strong">${escapeHtml(westernDigits(displayGameName(item.name, item.createdAt)))}</div>
        <div class="saved-subtitle">${escapeHtml(westernDigits(item.white))} <span dir="ltr">–</span> ${escapeHtml(westernDigits(item.black))}</div>
        <div class="saved-result" dir="ltr">${escapeHtml(item.result)}</div>
        <div class="saved-meta">${escapeHtml(formatSavedDate(item.createdAt))} · ${westernDigits(item.moveCount)} حرکت</div>
        <div class="saved-buttons">
          <button type="button" data-action="open" data-id="${item.id}">بازبینی</button>
          <button type="button" data-action="resume" data-id="${item.id}"${["1-0", "0-1", "1/2-1/2"].includes(item.result) ? " disabled title=\"بازی تمامشده قابل ادامه نیست\"" : ""}>ادامه بازی</button>
          <button type="button" data-action="rename" data-id="${item.id}">تغییر نام</button>
          <button type="button" data-action="export" data-id="${item.id}">PGN</button>
          <button type="button" class="danger" data-action="delete" data-id="${item.id}">حذف</button>
        </div>
      </article>`;
    })
    .join("");
}

/** Real preview: actual skin images on the same square colour scheme. */
function renderBoardSkinPreview(): void {
  const backRank = ["r", "n", "b", "q", "k", "b", "n", "r"];
  const rows = [
    { rank: 8, color: "b" as Side },
    { rank: 1, color: "w" as Side },
  ];
  boardSkinPreview.innerHTML = rows
    .map(
      ({ rank, color }) =>
        `<div class="preview-row">${backRank
          .map((type, file) => {
            const light = isLightSquare(file, rank);
            return `<span class="preview-square ${light ? "light" : "dark"}"><img src="${pieceSrc(color, type)}" alt="${PIECE_LABELS[`${color}${type}`] ?? "مهره"}"></span>`;
          })
          .join("")}</div>`,
    )
    .join("");
}

function applyBoardSkin(): void {
  document.body.dataset.skin = boardSkin;
  settingBoardSkin.value = boardSkin;
  renderBoardSkinPreview();
}

function renderTargetFocus(): void {
  settingTargetColor.value = targetColor;
  targetFocusBadge.textContent = `رنگ هدف: ${focusColorLabel(targetColor)} — تحلیل و اشتباهات از دید ${focusColorLabel(targetColor)}`;
  targetFocusBadge.dataset.target = targetColor;
}

function renderAll(): void {
  if (isPlayView()) {
    renderPlayAll();
    return;
  }
  const snapshot = game.snapshot();
  syncClockActivity(snapshot);
  renderPlayers(snapshot);
  renderStatus(snapshot);
  renderBoard(snapshot);
  renderMoveList(snapshot);
  renderAnalysis(snapshot);
  renderGameAnalysis(snapshot);
  renderToolbar(snapshot);
  renderSavedList();
  applyBoardOrientation();
  renderTargetFocus();
  document.body.classList.toggle("hide-analysis", !showAnalysis);
  document.body.classList.toggle("hide-history", !showHistory);
  previewBar.hidden = !previewFen;
  if (previewFen) previewText.textContent = previewTitle;
  reviewBar.hidden = !activeGameId;
  if (activeGameId) reviewInfo.textContent = reviewText(snapshot);
  settingPlayEnabled.checked = playEnabled;
}

async function checkEngineStatus(): Promise<void> {
  try {
    const response = await api.status();
    const status = (await response.json()) as {
      connected: boolean;
      engine: { path: string } | null;
      error: string | null;
    };
    if (status.connected && status.engine) {
      engineBadge.textContent = `Stockfish متصل — ${status.engine.path.split("/").pop()}`;
      engineBadge.className = "engine-badge ok";
    } else {
      engineBadge.textContent = status.error ?? "Stockfish در دسترس نیست";
      engineBadge.className = "engine-badge error";
    }
  } catch (error) {
    engineBadge.textContent = `خطای سرور محلی: ${error instanceof Error ? error.message : error}`;
    engineBadge.className = "engine-badge error";
  }
}

async function requestAnalysis(
  positionOverride?: { positionCommand: string; fen: string },
): Promise<void> {
  const seq = ++requestSeq;
  analysisController?.abort();
  analysisController = typeof AbortController === "function" ? new AbortController() : null;
  analyzing = true;
  analysis = null;
  renderAnalysis(game.snapshot());
  // Remove arrows of the previous position immediately, before the new
  // analysis result arrives.
  renderBoard(game.snapshot());

  const position = positionOverride ?? game.getEnginePosition();
  try {
    const response = await api.analyze(
      {
        positionCommand: position.uciPositionCommand,
        fen: position.fen,
        movetime: 1200,
      },
      analysisController?.signal,
    );
    const data = (await response.json()) as AnalysisState;
    if (seq !== requestSeq) return;
    analysis = data;
  } catch (error) {
    if (seq !== requestSeq) return;
    if ((error as Error).name === "AbortError") return;
    analysis = { ok: false, error: error instanceof Error ? error.message : String(error) };
  } finally {
    if (seq === requestSeq) {
      analyzing = false;
      renderAll();
    }
  }
}

function startGameAnalysisPolling(): void {
  stopGameAnalysisPolling();
  gameAnalysisTimer = window.setInterval(() => {
    void pollGameAnalysis();
  }, 700);
}

async function pollGameAnalysis(): Promise<void> {
  if (gameAnalysisPolling || !gameAnalysisProgress.active) return;
  gameAnalysisPolling = true;
  try {
    const response = await api.gameAnalysisStatus();
    if (!response.ok) throw new Error(await apiErrorMessage(response));
    const data = (await response.json()) as {
      ok: boolean;
      progress: AnalysisProgress;
    };
    gameAnalysisProgress = data.progress;
    let terminal = false;
    if (data.progress.done) {
      gameAnalysisResult = data.progress.result;
      stopGameAnalysisPolling();
      void setWakeLock(false);
      terminal = true;
    } else if (!data.progress.active && data.progress.error) {
      gameAnalysisResult = null;
      stopGameAnalysisPolling();
      void setWakeLock(false);
      terminal = true;
    }
    // Keep the poll cheap: only the progress bar changes during a long job.
    if (terminal) renderGameAnalysis(game.snapshot());
    else renderGameAnalysisProgress(data.progress);
  } catch (error) {
    stopGameAnalysisPolling();
    void setWakeLock(false);
    gameAnalysisProgress = {
      ...gameAnalysisProgress,
      active: false,
      done: false,
      saved: false,
      error: `خطا در دریافت پیشرفت تحلیل: ${error instanceof Error ? error.message : error}`,
    };
    renderGameAnalysis(game.snapshot());
  } finally {
    gameAnalysisPolling = false;
  }
}

async function startGameAnalysis(): Promise<void> {
  if (busyGameAnalysis || gameAnalysisProgress.active) return;
  const total = game.getHistory().length;
  if (total === 0) {
    showGameAnalysisMessage("هیچ حرکتی برای تحلیل وجود ندارد.", true);
    return;
  }

  busyGameAnalysis = true;
  clearGameAnalysisMessage();
  gameAnalysisResult = null;
  renderAll();

  try {
    const response = await api.startGameAnalysis({
      pgn: game.exportFullPgn(),
      gameId: activeGameId,
      mode: gameAnalysisMode,
    });
    const data = (await response.json()) as {
      ok: boolean;
      error?: string;
      jobId?: string;
    };
    if (!response.ok || !data.ok || !data.jobId) {
      throw new Error(data.error ?? "شروع تحلیل بازی ناموفق بود.");
    }

    gameAnalysisProgress = {
      jobId: data.jobId,
      active: true,
      processed: 0,
      total,
      cancelled: false,
      done: false,
      saved: false,
      error: null,
      result: null,
    };
    startGameAnalysisPolling();
    void setWakeLock(true);
    renderAll();
  } catch (error) {
    showGameAnalysisMessage(
      error instanceof Error ? error.message : String(error),
      true,
    );
  } finally {
    busyGameAnalysis = false;
    renderAll();
  }
}

async function stopGameAnalysis(): Promise<void> {
  stopGameAnalysisPolling();
  gameAnalysisProgress = {
    ...gameAnalysisProgress,
    active: false,
    cancelled: true,
    done: false,
    saved: false,
    result: null,
  };
  gameAnalysisResult = null;
  renderAll();
  void setWakeLock(false);
  try {
    await api.stopGameAnalysis();
  } catch {
    // The local job is cancelled on the client even if polling is interrupted.
  }
}

async function loadCachedGameAnalysis(gameId: string): Promise<void> {
  const seq = ++cachedAnalysisSeq;
  const requestResult = (mode: AnalysisMode) =>
    api.cachedGameAnalysis(gameId, mode).then(async (response) => ({
      response,
      data: (await response.json()) as {
        ok: boolean;
        error?: string;
        code?: string;
        reason?: string;
        storedMode?: string;
        result?: GameAnalysisResult;
      },
    }));
  try {
    let attempt = await requestResult(gameAnalysisMode);
    // A deep result must survive a reload even when the select still shows
    // "fast": adopt the stored mode once, then retry with that exact mode.
    if (
      attempt.response.status === 409 &&
      attempt.data.code === "analysis_mismatch" &&
      attempt.data.reason === "settings" &&
      (attempt.data.storedMode === "fast" || attempt.data.storedMode === "deep") &&
      attempt.data.storedMode !== gameAnalysisMode
    ) {
      gameAnalysisMode = attempt.data.storedMode;
      gameAnalysisModeSelect.value = gameAnalysisMode;
      try {
        localStorage.setItem(GAME_ANALYSIS_MODE_KEY, gameAnalysisMode);
      } catch {
        // Optional preference only.
      }
      renderAll();
      attempt = await requestResult(gameAnalysisMode);
    }
    const response = attempt.response;
    const data = attempt.data;
    if (response.status === 404) return;
    // A response from a previously opened game must never overwrite this one.
    if (seq !== cachedAnalysisSeq || activeGameId !== gameId) return;
    if (!response.ok || !data.ok || !data.result) {
      if (response.status === 409) {
        showGameAnalysisMessage(
          data.code === "analysis_mismatch"
            ? `${data.error ?? "تحلیل ذخیرهشده نامعتبر است."} فایل تحلیل حفظ شد.`
            : data.error ?? "تحلیل ذخیرهشده نامعتبر است.",
          true,
        );
      }
      return;
    }
    gameAnalysisResult = data.result;
    gameAnalysisProgress = {
      ...EMPTY_GAME_ANALYSIS_PROGRESS,
      processed: data.result.moves.length,
      total: data.result.moves.length,
      done: true,
      saved: true,
      result: data.result,
    };
    clearGameAnalysisMessage();
    renderAll();
  } catch {
    // A missing cached analysis simply means the user must start a new one.
  }
}

async function loadSavedGames(): Promise<void> {
  try {
    const response = await api.listGames();
    if (!response.ok) throw new Error(await apiErrorMessage(response));
    const data = (await response.json()) as {
      ok: boolean;
      games: SavedGameSummary[];
    };
    savedGames = data.games ?? [];
    renderAll();
  } catch (error) {
    showSavedMessage(
      `خطا در بارگذاری بازیهای ذخیرهشده: ${error instanceof Error ? error.message : error}`,
      true,
    );
  }
}

function applyPlayerColor(color: Side, persist: boolean): void {
  playerColor = normalizePlayerColor(color);
  // Flipping the board while reviewing changes this game's view only.
  if (activeGameId) savedBoardOrientation = playerColor;
  if (persist) {
    preferredPlayerColor = playerColor;
    try {
      localStorage.setItem(PLAYER_COLOR_KEY, playerColor);
    } catch {
      // Private browsing may block localStorage; the in-memory choice still works.
    }
  }
  clearSelection();
  renderAll();
}

function openNewGameDialog(): void {
  fillNewGameLevelSelect(newGameWhiteLevel);
  fillNewGameLevelSelect(newGameBlackLevel);
  const seconds = Math.round(preferredClockConfig.initialSeconds);
  if ((CLOCK_PRESETS_SECONDS as readonly number[]).includes(seconds)) {
    newGameTime.value = String(seconds);
  } else {
    newGameTime.value = "custom";
    newGameCustom.value = String(Math.max(1, Math.round(seconds / 60)));
  }
  newGameIncrement.value = String(preferredClockConfig.incrementSeconds);
  updateTimeControlUi();
  newGameModal.hidden = false;
}

function closeNewGameDialog(): void {
  newGameModal.hidden = true;
}

function startNewGameWithColor(color: Side): void {
  const config = selectedClockConfig();
  preferredClockConfig = config;
  persistClockConfig(config);
  applyNewGameStrengths(color);
  closeNewGameDialog();
  if (playEnabled) {
    activatePlayGame(new ChessGame(), null, color);
  } else {
    applyPlayerColor(color, true);
    startNewGame(config);
  }
}

function leaveReview(): void {
  if (!activeGameId && !reviewReturn) return;
  applySession(exitReviewState(currentSession()));
  savedBoardOrientation = null;
  if (reviewReturn) {
    const previous = reviewReturn;
    reviewReturn = null;
    game.importPgn(previous.pgn);
    playerColor = previous.color;
    clock = clockFromSaved(previous.savedClock);
    clockPausedByUser = previous.paused;
    clockWinner = previous.winner;
    saveWhite.value = previous.white;
    saveBlack.value = previous.black;
    saveResult.value = previous.result;
  } else {
    game.newGame();
  }
  resetGameAnalysis();
  clearSelection();
  exitPreview();
  renderAll();
  void requestAnalysis();
}

function startNewGame(config: ClockConfig = preferredClockConfig): void {
  game.newGame();
  activeGameId = null;
  savedBoardOrientation = null;
  reviewReturn = null;
  currentSavedName = null;
  clockWinner = null;
  clockPausedByUser = false;
  clock = createClock(config, Date.now());
  resetGameAnalysis();
  clearSelection();
  exitPreview();
  renderAll();
  void requestAnalysis();
}

async function openSavedGame(id: string): Promise<void> {
  if (playEnabled || playGame) await exitPlayMode();
  // Defensive: no stale play session may survive into Review. This is what
  // locks the four move buttons and replaces the saved board orientation.
  // Keep activeGameId until the previous review has been captured below.
  playEnabled = false;
  playGame = null;
  playGameId = null;
  settingPlayEnabled.checked = false;
  try {
    const response = await api.getGame(id);
    if (!response.ok) throw new Error(await apiErrorMessage(response));
    const data = (await response.json()) as { ok: boolean; game: SavedGameRecord };
    const record = data.game;
    currentSavedName = displayGameName(record.name, record.createdAt);
    if (!activeGameId && !playEnabled && game.getHistory().length > 0) {
      reviewReturn = {
        pgn: game.exportFullPgn(),
        color: playerColor,
        savedClock: clockToSaved(clock, Date.now()),
        paused: clockPausedByUser,
        winner: clockWinner,
        white: saveWhite.value,
        black: saveBlack.value,
        result: saveResult.value,
      };
    }
    applySession(enterReviewState(currentSession(), record.id));

    game.importPgn(record.pgn);
    // Board orientation is per saved game, independent of the global colour
    // preference and of the side to move.
    savedBoardOrientation = boardOrientationFromRecord(record);
    playerColor = savedBoardOrientation;
    // Old games have no clock: a sane default is frozen during review.
    clock = clockFromSaved(normalizeSavedClock(record.clock) ?? defaultSavedClock(preferredClockConfig));
    clockPausedByUser = true;
    clockWinner = clock.winner;
    if (clockWinner) saveResult.value = clockWinner === "w" ? "1-0" : "0-1";
    resetGameAnalysis();
    saveWhite.value = record.white;
    saveBlack.value = record.black;
    saveResult.value = ["*", "1-0", "0-1", "1/2-1/2"].includes(record.result)
      ? record.result
      : "*";
    clearSelection();
    exitPreview();
    renderAll();
    void requestAnalysis();
    void loadCachedGameAnalysis(record.id);
    showSavedMessage("بازی ذخیرهشده باز شد. میتوانید حرکات را بازبینی کنید.");
  } catch (error) {
    showSavedMessage(
      `خطا در بازکردن بازی: ${error instanceof Error ? error.message : error}`,
      true,
    );
  }
}

/** Resume a saved game directly from its stored PGN, without re-importing. */
async function resumeSavedGame(id: string): Promise<void> {
  if (playEnabled) await exitPlayMode();
  if (activeGameId) leaveReview();
  try {
    const response = await api.getGame(id);
    if (!response.ok) throw new Error(await apiErrorMessage(response));
    const data = (await response.json()) as { ok: boolean; game: SavedGameRecord };
    const record = data.game;
    currentSavedName = displayGameName(record.name, record.createdAt);

    const resumed = new ChessGame();
    resumed.importPgn(record.pgn);
    const state = resumed.snapshot();
    const finished =
      state.isGameOver || ["1-0", "0-1", "1/2-1/2"].includes(record.result);
    if (finished) {
      showSavedMessage("این بازی تمام شده است؛ قابل ادامه نیست. آنرا بازبینی کنید.", true);
      return;
    }

    // Old records lack these fields: keep the current UI preferences.
    if (record.playMode === "pvp" || record.playMode === "ai") {
      playMode = record.playMode;
    }
    if (record.playHumanColor === "w" || record.playHumanColor === "b") {
      playHumanColor = record.playHumanColor;
    }
    if (isPlayLevel(record.playPlayerLevel)) {
      playPlayerLevel = record.playPlayerLevel;
    }
    if (isPlayLevel(record.playOpponentLevel)) {
      playOpponentLevel = record.playOpponentLevel;
    }
    persistPlayLevel(PLAY_PLAYER_LEVEL_KEY, playPlayerLevel);
    persistPlayLevel(PLAY_OPPONENT_LEVEL_KEY, playOpponentLevel);

    saveWhite.value = record.white;
    saveBlack.value = record.black;
    saveResult.value = ["*", "1-0", "0-1", "1/2-1/2"].includes(record.result)
      ? record.result
      : "*";
    applySession(resumeGame(currentSession(), record.id));
    resetGameAnalysis();
    // Keep a frozen snapshot: re-saving without a real move must not rewrite
    // the record's clock with elapsed wall time or the current UI preferences.
    playResumeClock = normalizeSavedClock(record.clock);
    playResumeMoveCount = resumed.getHistory().length;
    savedBoardOrientation = null;
    activatePlayGame(
      resumed,
      record.id,
      boardOrientationFromRecord(record),
      resumeSavedClockForPlay(
        record.clock,
        state.turn,
        preferredClockConfig,
        Date.now(),
      ),
    );
    showSavedMessage("بازی ذخیرهشده از آخرین position ادامه مییابد.");
  } catch (error) {
    showSavedMessage(
      `خطا در ادامهٔ بازی: ${error instanceof Error ? error.message : error}`,
      true,
    );
  }
}

function openImportedPayload(payload: PgnPayload): void {
  game.importPgn(payload.pgn);
  activeGameId = null;
  savedBoardOrientation = null;
  reviewReturn = null;
  currentSavedName = null;
  playerColor = preferredPlayerColor;
  clockWinner = null;
  // An imported game may already have an odd number of plies: the clock must
  // belong to the side to move, not always to White. A finished game is frozen.
  clock = createClockForSide(preferredClockConfig, game.snapshot().turn, Date.now());
  clockPausedByUser = payload.result !== "*" || game.snapshot().isGameOver;
  resetGameAnalysis();
  saveWhite.value = payload.white === "?" ? "" : payload.white;
  saveBlack.value = payload.black === "?" ? "" : payload.black;
  saveResult.value = ["*", "1-0", "0-1", "1/2-1/2"].includes(payload.result)
    ? payload.result
    : "*";
  clearSelection();
  exitPreview();
  renderAll();
  void requestAnalysis();
}

async function saveCurrentGame(): Promise<void> {
  if (busySave) return;
  const savingPlayGame = playEnabled && playGame !== null;
  const source = savingPlayGame ? playGame! : game;
  if (source.getHistory().length === 0) {
    showSavedMessage("هیچ حرکتی برای ذخیره وجود ندارد.", true);
    return;
  }
  const requestTarget = saveRequest(currentSession());
  const updatingId = requestTarget.method === "PUT" ? saveTargetId(currentSession()) : null;
  // A resumed game with no new moves keeps the frozen record clock. Wall time
  // passing over a live clock is not a real content change to persist.
  const noRealPlayChange =
    savingPlayGame &&
    updatingId !== null &&
    playResumeClock !== null &&
    source.getHistory().length === playResumeMoveCount;
  const savedClockValue = noRealPlayChange
    ? playResumeClock!
    : clockToSaved(clock, Date.now());

  saveModal.hidden = true;
  busySave = true;
  el<HTMLButtonElement>("btn-save-confirm").disabled = true;
  try {
    const response = await api.request(requestTarget.url, {
        method: requestTarget.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pgn: source.exportFullPgn(),
          moves: source.getHistory(),
          white: saveWhite.value.trim() || "سفید",
          black: saveBlack.value.trim() || "سیاه",
          result: saveResult.value,
          name: saveName.value,
          playerColor,
          boardOrientation: playerColor,
          clock: savedClockValue,
          ...(savingPlayGame
            ? {
                playMode,
                playHumanColor,
                playPlayerLevel,
                playOpponentLevel,
              }
            : {}),
        }),
    });
    const data = (await response.json()) as {
      ok: boolean;
      error?: string;
      unchanged?: boolean;
      game?: SavedGameRecord;
    };

    if (!response.ok || !data.game) {
      showSavedMessage(data.error ?? "ذخیره بازی ناموفق بود.", true);
      return;
    }

    const hadCurrentAnalysis = gameAnalysisResult !== null;
    currentSavedName = displayGameName(data.game.name, data.game.createdAt);
    const session = currentSession();
    applySession(
      savingPlayGame
        ? resumeGame(session, data.game.id)
        : enterReviewState(session, data.game.id),
    );
    if (savingPlayGame && !data.unchanged) {
      playResumeClock = savedClockValue;
      playResumeMoveCount = source.getHistory().length;
    }
    await loadSavedGames();
    if (data.unchanged) {
      showSavedMessage("تغییر جدیدی برای ذخیره وجود ندارد؛ رکورد قبلی دستنخورده ماند.");
    } else if (savingPlayGame) {
      showSavedMessage(
        updatingId
          ? "ادامهٔ بازی ذخیره و آخرین وضعیت بهروزرسانی شد."
          : "بازی حالت بازی ذخیره شد.",
      );
    } else {
      showSavedMessage(
        hadCurrentAnalysis
          ? "بازی ذخیره شد. تحلیل بازی فعلی در حافظه بود؛ برای پیوند آن به بازی ذخیرهشده، بازی را باز کنید و دوباره تحلیل را آغاز کنید."
          : "بازی با موفقیت ذخیره شد.",
      );
    }
  } catch (error) {
    showSavedMessage(
      `ذخیره بازی ناموفق بود: ${error instanceof Error ? error.message : error}`,
      true,
    );
  } finally {
    busySave = false;
    el<HTMLButtonElement>("btn-save-confirm").disabled = false;
  }
}

function requestDelete(id: string): void {
  const item = savedGames.find((gameItem) => gameItem.id === id);
  if (!item) return;
  pendingDeleteId = id;
  confirmText.textContent = `بازی «${item.white} – ${item.black}» حذف شود؟ این عمل قابل بازگشت نیست.`;
  confirmModal.hidden = false;
}

async function confirmDelete(): Promise<void> {
  if (!pendingDeleteId) return;
  const id = pendingDeleteId;
  pendingDeleteId = null;
  confirmModal.hidden = true;

  try {
    const response = await api.deleteGame(id);
    if (!response.ok) throw new Error(await apiErrorMessage(response));
    if (activeGameId === id) {
      activeGameId = null;
      resetGameAnalysis();
    }
    await loadSavedGames();
    showSavedMessage("بازی حذف شد.");
  } catch (error) {
    showSavedMessage(
      `خطا در حذف بازی: ${error instanceof Error ? error.message : error}`,
      true,
    );
  }
}

async function exportGame(id: string): Promise<void> {
  try {
    const response = await api.exportPgn(id);
    if (!response.ok) throw new Error(await apiErrorMessage(response));
    const blob = new Blob([await response.text()], {
      type: "application/x-chess-pgn;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `game-${id.slice(0, 8)}.pgn`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showSavedMessage("فایل PGN صادر شد.");
  } catch (error) {
    showSavedMessage(
      `خطا در صدور PGN: ${error instanceof Error ? error.message : error}`,
      true,
    );
  }
}

async function importPgnFile(): Promise<void> {
  const file = pgnFile.files?.[0];
  if (!file || busyImport) return;
  if (file.size > 2_000_000) {
    showSavedMessage("فایل PGN بیش از حد بزرگ است.", true);
    pgnFile.value = "";
    return;
  }

  busyImport = true;
  try {
    const pgn = await file.text();
    const response = await api.importPgn(pgn);
    const data = (await response.json()) as {
      ok: boolean;
      error?: string;
      payload?: PgnPayload;
    };
    if (!response.ok || !data.payload) {
      showSavedMessage(data.error ?? "وارد کردن PGN ناموفق بود.", true);
      return;
    }

    openImportedPayload(data.payload);
    showSavedMessage(
      `PGN معتبر بود و ${westernDigits(data.payload.moveCount)} حرکت وارد شد.`,
    );
  } catch (error) {
    showSavedMessage(
      `وارد کردن PGN ناموفق بود: ${error instanceof Error ? error.message : error}`,
      true,
    );
  } finally {
    busyImport = false;
    pgnFile.value = "";
  }
}

function renderPlayArrows(): string {
  if (
    !shouldShowPlayArrows({
      playEnabled,
      showArrows,
      turn: playGame?.snapshot().turn ?? "w",
      humanColor: playHumanColor,
      mode: playMode,
      autoApply: playAutoApply,
      hasArrows: playArrows.length > 0,
    })
  ) {
    return "";
  }
  const colors = ["#4ade80", "#facc15", "#60a5fa"];
  const offsets = [0, -12, 12];
  const defs = colors
    .map((color, i) => `<marker id="play-arrow-${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${color}" opacity="0.95"/></marker>`)
    .join("");
  const lines = playArrows
    .slice(0, 3)
    .map((uci, i) => {
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return "";
      const from = squareCenter(uci.slice(0, 2), playerColor);
      const to = squareCenter(uci.slice(2, 4), playerColor);
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const length = Math.hypot(dx, dy) || 1;
      const offset = offsets[i] ?? 0;
      const ox = (-dy / length) * offset;
      const oy = (dx / length) * offset;
      return `<line x1="${from.x + ox}" y1="${from.y + oy}" x2="${to.x + ox}" y2="${to.y + oy}" stroke="${colors[i]}" stroke-width="12" stroke-linecap="round" opacity="0.9" marker-end="url(#play-arrow-${i})"/>`;
    })
    .join("");
  return `<svg class="arrows" viewBox="0 0 800 800" aria-hidden="true"><defs>${defs}</defs>${lines}</svg>`;
}

function playStatusText(): string {
  if (!playGame) return "";
  const turn = playGame.snapshot().turn;
  const level = playLevelForTurn();
  const label =
    level === "max"
      ? "حداکثر قدرت Stockfish"
      : `سطح هدف تقریبی ${westernDigits(level)}`;
  if (playBusy) return `در حال جستجو — ${focusColorLabel(turn)} · ${label}`;
  return `${focusColorLabel(turn)} · ${label}${playMessage ? ` — ${playMessage}` : ""}`;
}

function renderPlayAll(): void {
  // A stale play callback must never repaint the board, orientation or
  // navigation controls after the UI has switched to Review/analysis.
  if (!isPlayView()) return;
  const snapshot = playGame.snapshot();
  syncClockActivity(snapshot);
  renderPlayers(snapshot);
  renderStatus(snapshot);
  renderBoard(snapshot, renderPlayArrows());
  renderMoveList(snapshot);
  renderToolbar(snapshot);
  applyBoardOrientation();
  renderTargetFocus();
  settingPlayEnabled.checked = true;
  updatePlayModeUi();
  settingPlayHumanColor.value = playHumanColor;
  settingPlayPlayerLevel.value = String(playPlayerLevel);
  settingPlayOpponentLevel.value = String(playOpponentLevel);
  playStatusEl.textContent = playStatusText();
  btnPlayStop.disabled = !playBusy;
  previewBar.hidden = true;
  reviewBar.hidden = true;
  document.body.classList.toggle("hide-analysis", !showAnalysis);
  document.body.classList.toggle("hide-history", !showHistory);
}

function stopPlayPolling(): void {
  if (playTimer !== null) {
    window.clearInterval(playTimer);
    playTimer = null;
  }
  playPolling = false;
}

async function startPlaySearch(autoApply: boolean): Promise<void> {
  if (!playEnabled || !playGame) return;
  const seq = ++playSeq;
  playBusy = true;
  playAutoApply = autoApply;
  playArrows = [];
  playMessage = "";
  renderPlayAll();
  try {
    const snapshot = playGame.snapshot();
    const response = await api.playStart({
      fen: snapshot.startFen,
      moves: playGame.getHistory().map((move) => move.uci),
      level: playLevelForTurn(),
    });
    const data = (await response.json()) as { ok: boolean; error?: string };
    if (seq !== playSeq) return;
    if (!response.ok || !data.ok) {
      playBusy = false;
      playMessage = data.error ?? "شروع جستجوی بازی ناموفق بود.";
      renderPlayAll();
      return;
    }
    stopPlayPolling();
    playTimer = window.setInterval(() => {
      void pollPlay(seq);
    }, 300);
  } catch (error) {
    if (seq !== playSeq) return;
    playBusy = false;
    playMessage = error instanceof Error ? error.message : String(error);
    renderPlayAll();
  }
}

async function pollPlay(seq: number): Promise<void> {
  if (playPolling) return;
  playPolling = true;
  try {
    const response = await api.playStatus();
    if (!response.ok) throw new Error(await apiErrorMessage(response));
    const data = (await response.json()) as {
      ok: boolean;
      progress: {
        active: boolean;
        done: boolean;
        processed: number;
        error: string | null;
        result: {
          chosen: string | null;
          arrows: string[];
          stable: boolean;
          error: string | null;
          safetyStopped: boolean;
        } | null;
      };
    };
    if (seq !== playSeq) return;
    const progress = data.progress;
    if (progress.active) {
      playMessage = `iteration ${westernDigits(progress.processed)}`;
      renderPlayAll();
      return;
    }
    if (!progress.done) return;
    stopPlayPolling();
    playBusy = false;
    const result = progress.result;
    if (!result || result.error) {
      playMessage = result?.error ?? progress.error ?? "جستجو نتیجهای نداد.";
      playArrows = [];
    } else {
      // Never display the opponent's analysis arrows. Suggestions are only
      // shown for the human player's own turn.
      playArrows =
        !playAutoApply &&
        (playMode === "pvp" || playGame?.snapshot().turn === playHumanColor)
          ? result.arrows
          : [];
      const warning = result.stable
        ? ""
        : result.safetyStopped
          ? " · توقف ایمنی دستگاه، نتیجه ناپایدار"
          : " · نتیجه ناپایدار";
      playMessage = `${warning}`;
      if (playAutoApply && result.chosen && playGame && !clockWinner) {
        const mover = playGame.snapshot().turn;
        const applied = playGame.playMove(result.chosen);
        if (applied.ok) {
          applyPlayClockForMove(mover);
          // The arrows belonged to the position before the engine moved.
          playArrows = [];
        } else {
          playMessage = "حرکت انتخابشده قانونی نبود و اجرا نشد.";
        }
      }
    }
    renderPlayAll();
    if (!result?.error && playAutoApply && playGame && !playGame.snapshot().isGameOver) {
      void startPlaySearch(false);
    }
  } catch (error) {
    if (seq !== playSeq) return;
    stopPlayPolling();
    playBusy = false;
    playMessage = `خطا در جستجوی بازی: ${error instanceof Error ? error.message : error}`;
    renderPlayAll();
  } finally {
    playPolling = false;
  }
}

function playCommitMove(uci: string): void {
  if (!playGame || clockWinner) return;
  const mover = playGame.snapshot().turn;
  const result = playGame.playMove(uci);
  clearSelection();
  exitPreview();
  if (result.ok) {
    applyPlayClockForMove(mover);
    // Discard an in-flight suggestion search for the previous position.
    playSeq++;
    stopPlayPolling();
    playBusy = false;
    playArrows = [];
    renderPlayAll();
    void startPlaySearch(playMode === "ai");
  }
}

/** Shared activation for a fresh game and a resumed saved game. */
function activatePlayGame(
  source: ChessGame,
  gameId: string | null,
  orientationOverride?: Side,
  clockOverride?: ClockState,
): void {
  playEnabled = true;
  playGame = source;
  playGameId = gameId;
  playArrows = [];
  playMessage = "";
  clockPausedBeforePlay = clockPausedByUser;
  clockWinner = null;
  clock =
    clockOverride ??
    createClockForSide(
      preferredClockConfig,
      source.snapshot().turn,
      Date.now(),
    );
  clockPausedByUser = clockOverride
    ? !clockOverride.running || Boolean(clockOverride.winner)
    : source.snapshot().isGameOver;
  const orientation = orientationOverride ?? playHumanColor;
  applyPlayerColor(orientation, gameId === null);
  clearSelection();
  persistPlayEnabled(true);
  renderAll();
  // In PvE, Stockfish moves first when the human plays Black.
  void startPlaySearch(
    playMode === "ai" && source.snapshot().turn !== playHumanColor,
  );
}

async function enterPlayMode(): Promise<void> {
  if (activeGameId) leaveReview();
  playResumeClock = null;
  playResumeMoveCount = 0;
  applySession(enterPlayState(currentSession()));
  activatePlayGame(new ChessGame(), null);
}

async function exitPlayMode(): Promise<void> {
  playSeq++;
  stopPlayPolling();
  playBusy = false;
  try {
    await api.playExit();
  } catch {
    // Local server may be restarting; in-memory state is still reset.
  }
  applySession(exitPlayState(currentSession()));
  playGame = null;
  playResumeClock = null;
  playResumeMoveCount = 0;
  playArrows = [];
  playMessage = "";
  clockPausedByUser = clockPausedBeforePlay;
  persistPlayEnabled(false);
  clearSelection();
  renderAll();
  void requestAnalysis();
}

function commitMove(uci: string): void {
  if (playEnabled && playGame) {
    playCommitMove(uci);
    return;
  }
  const mover = game.snapshot().turn;
  const result = game.playMove(uci);
  // chess.js is the only legality authority; an illegal move must not touch clocks.
  if (result.ok && !previewFen && !activeGameId && !clockWinner) {
    clock = applyMoveClock(clock, mover, Date.now());
    applyClockWinner();
  }
  clearSelection();
  exitPreview();
  renderAll();
  if (result.ok) void requestAnalysis();
}

function handleSquareClick(square: string): void {
  if (previewFen || clockWinner) return;
  if (activeGameId && !playEnabled) {
    showSavedMessage("در حالت بازبینی نمیتوان حرکت جدید زد. ابتدا به بازی جدید بازگردید.");
    return;
  }
  if (playEnabled) {
    if (!playGame) return;
    // In PvP both colours are played by the human; in PvE only one.
    if (playMode === "ai" && playGame.snapshot().turn !== playHumanColor) return;
    // A suggestion-only search (autoApply=false) must not block the human.
    if (playBusy && playAutoApply) return;
  }
  const activeGame = playEnabled && playGame ? playGame : game;
  const snapshot = activeGame.snapshot();
  if (snapshot.isGameOver) return;

  if (selected) {
    const exact = targets.find((move) => move.slice(0, 4) === `${selected}${square}`);
    if (exact) {
      const promotions = targets.filter(
        (move) => move.slice(0, 4) === `${selected}${square}` && move.length === 5,
      );
      if (promotions.length > 0) {
        promotionTarget = { from: selected, to: square };
        promotionModal.hidden = false;
        return;
      }
      commitMove(`${selected}${square}`);
      return;
    }
  }

  const piece = findPiece(activeGame.getBoard(), square);
  if (piece && piece.color === snapshot.turn) {
    selected = square;
    targets = activeGame.getLegalMoves(square);
  } else {
    clearSelection();
  }
  renderAll();
}

function showPreview(title: string, pv: string[], baseFen?: string): void {
  if (pv.length === 0) return;
  previewTitle = title;
  previewPv = pv;
  try {
    const temp = new Chess(baseFen ?? game.getFen());
    for (const uci of pv) temp.move(uciToDescriptor(uci) as never);
    previewFen = temp.fen();
    clearSelection();
    renderAll();
    // The analysis panel must describe the position being previewed.
    void requestAnalysis({
      positionCommand: `position fen ${previewFen}`,
      fen: previewFen,
    });
  } catch {
    previewFen = null;
    previewPv = [];
    renderAll();
    void requestAnalysis();
  }
}

boardEl.addEventListener("click", (event) => {
  const squareEl = (event.target as HTMLElement).closest<HTMLElement>("[data-square]");
  if (squareEl?.dataset.square) handleSquareClick(squareEl.dataset.square);
});

moveListEl.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-ply]");
  if (!button) return;
  const ply = Number(button.dataset.ply);
  exitPreview();
  clearSelection();
  game.goToPly(ply);
  renderAll();
  void requestAnalysis();
});

analysisBody.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-pv]");
  if (!button?.dataset.pv) return;
  const pv = button.dataset.pv.split(" ").filter(Boolean);
  showPreview(button.querySelector(".pv")?.textContent ?? "خط پیشنهادی", pv);
});

gameAnalysisMoves.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-analysis-ply]");
  if (!button) return;
  const ply = Number(button.dataset.analysisPly);
  exitPreview();
  clearSelection();
  game.goToPly(ply);
  renderAll();
  // Keep the live MultiPV panel in sync with the newly displayed position.
  void requestAnalysis();
});

gameAnalysisCurrent.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-analysis-pv]");
  if (!button?.dataset.analysisPv) return;
  const pv = button.dataset.analysisPv.split(" ").filter(Boolean);
  showPreview("ادامه پیشنهادی موتور", pv, button.dataset.analysisFen);
});

gameAnalysisModeSelect.addEventListener("change", () => {
  gameAnalysisMode = gameAnalysisModeSelect.value === "deep" ? "deep" : "fast";
  try {
    localStorage.setItem(GAME_ANALYSIS_MODE_KEY, gameAnalysisMode);
  } catch {
    // Optional preference; in-memory mode still works.
  }
  resetGameAnalysis();
  renderAll();
});
gameAnalysisStart.addEventListener("click", () => {
  void startGameAnalysis();
});
gameAnalysisStop.addEventListener("click", () => {
  void stopGameAnalysis();
});
document.addEventListener("visibilitychange", () => {
  // A held wake lock means the user wants the long analysis to keep running.
  if (document.hidden && gameAnalysisProgress.active && !wakeLockHeld) {
    void stopGameAnalysis();
  }
});

el<HTMLButtonElement>("btn-new").addEventListener("click", openNewGameDialog);
el<HTMLButtonElement>("btn-review-new").addEventListener("click", leaveReview);
el<HTMLButtonElement>("btn-new-game-cancel").addEventListener("click", closeNewGameDialog);
newGameModal.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  const choice = target.closest<HTMLButtonElement>("[data-player-color]");
  if (choice?.dataset.playerColor) {
    startNewGameWithColor(normalizePlayerColor(choice.dataset.playerColor));
    return;
  }
  if (target === newGameModal) closeNewGameDialog();
});
function setMenuOpen(open: boolean): void {
  appMenu.classList.toggle("open", open);
  btnMenu.setAttribute("aria-expanded", String(open));
  if (open) {
    appMenu.querySelectorAll<HTMLButtonElement>("[data-menu-item]").forEach((button) => {
      const isPlay = button.dataset.menuItem === "play";
      button.setAttribute("aria-current", String(isPlay === playEnabled));
    });
  }
}

btnMenu.addEventListener("click", (event) => {
  event.stopPropagation();
  setMenuOpen(!appMenu.classList.contains("open"));
});

appMenu.querySelectorAll<HTMLButtonElement>("[data-menu-item]").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.dataset.menuItem;
    if (item === "analysis") {
      if (playEnabled) void exitPlayMode();
      else if (activeGameId) leaveReview();
    } else if (item === "play") {
      if (activeGameId) leaveReview();
      if (!playEnabled) void enterPlayMode();
    } else if (item === "settings") {
      el<HTMLElement>("settings-panel").scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
    setMenuOpen(false);
  });
});

document.addEventListener("click", (event) => {
  if (!appMenu.classList.contains("open")) return;
  if (!(event.target as HTMLElement).closest(".topbar")) setMenuOpen(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenuOpen(false);
});

settingPlayerColor.addEventListener("change", () => {
  applyPlayerColor(normalizePlayerColor(settingPlayerColor.value), true);
});
updatePlayModeUi();
settingPlayMode.addEventListener("change", () => {
  playMode = settingPlayMode.value === "pvp" ? "pvp" : "ai";
  try {
    localStorage.setItem(PLAY_MODE_KEY, playMode);
  } catch {
    // Optional preference.
  }
  updatePlayModeUi();
  playArrows = [];
  if (playEnabled && playGame) {
    renderPlayAll();
    void startPlaySearch(
      playMode === "ai" && playGame.snapshot().turn !== playHumanColor,
    );
  }
});
settingPlayHumanColor.value = playHumanColor;
settingPlayHumanColor.addEventListener("change", () => {
  playHumanColor = settingPlayHumanColor.value === "b" ? "b" : "w";
  try {
    localStorage.setItem(PLAY_HUMAN_COLOR_KEY, playHumanColor);
  } catch {
    // Optional preference.
  }
  applyPlayerColor(playHumanColor, true);
  playArrows = [];
  if (playEnabled && playGame) {
    renderPlayAll();
    void startPlaySearch(
      playMode === "ai" && playGame.snapshot().turn !== playHumanColor,
    );
  }
});
fillPlayLevelSelect(settingPlayPlayerLevel, playPlayerLevel);
fillPlayLevelSelect(settingPlayOpponentLevel, playOpponentLevel);
settingPlayEnabled.addEventListener("change", () => {
  if (settingPlayEnabled.checked === playEnabled) return;
  if (settingPlayEnabled.checked) {
    if (activeGameId) leaveReview();
    void enterPlayMode();
  } else {
    void exitPlayMode();
  }
});
settingPlayPlayerLevel.addEventListener("change", () => {
  const value = settingPlayPlayerLevel.value;
  playPlayerLevel = value === "max" ? "max" : Number(value);
  persistPlayLevel(PLAY_PLAYER_LEVEL_KEY, playPlayerLevel);
  playArrows = [];
  if (playEnabled) {
    renderPlayAll();
    void startPlaySearch(false);
  }
});
settingPlayOpponentLevel.addEventListener("change", () => {
  const value = settingPlayOpponentLevel.value;
  playOpponentLevel = value === "max" ? "max" : Number(value);
  persistPlayLevel(PLAY_OPPONENT_LEVEL_KEY, playOpponentLevel);
  playArrows = [];
  if (playEnabled) {
    renderPlayAll();
    void startPlaySearch(false);
  }
});
btnPlayStop.addEventListener("click", () => {
  void api.playStop().then(() => {
    playSeq++;
    stopPlayPolling();
    playBusy = false;
    playMessage = "جستجو توسط کاربر متوقف شد.";
    if (playEnabled) renderPlayAll();
  }).catch(() => undefined);
});
settingBoardSkin.addEventListener("change", () => {
  const value = settingBoardSkin.value;
  boardSkin = BOARD_SKINS.includes(value as BoardSkin) ? (value as BoardSkin) : "classic";
  try {
    localStorage.setItem(BOARD_SKIN_KEY, boardSkin);
  } catch {
    // Optional preference.
  }
  applyBoardSkin();
  renderAll();
});
settingTargetColor.addEventListener("change", () => {
  const color: Side = settingTargetColor.value === "b" ? "b" : "w";
  targetColor = color;
  persistTargetColor(color);
  // Raw Stockfish scores are already in memory; only their interpretation
  // changes, so no extra engine search is needed.
  renderAll();
});
newGameTime.addEventListener("change", updateTimeControlUi);
newGameCustom.addEventListener("input", updateTimeControlUi);
newGameIncrement.addEventListener("input", updateTimeControlUi);
btnClock.addEventListener("click", () => {
  if (activeGameId || previewFen || clockWinner) return;
  const snapshot = game.snapshot();
  if (snapshot.isGameOver || snapshot.cursor !== snapshot.moves.length) return;
  clockPausedByUser = !clockPausedByUser;
  clock = clockPausedByUser
    ? pauseClock(clock, Date.now())
    : resumeClock(clock, Date.now());
  applyClockWinner();
  renderAll();
});
settingWakeLock.addEventListener("change", () => {
  wakeLockEnabled = settingWakeLock.checked;
  persistWakeLockEnabled(wakeLockEnabled);
  if (!wakeLockEnabled) void setWakeLock(false);
  renderWakeLockStatus(null);
});
el<HTMLButtonElement>("btn-start").addEventListener("click", () => reviewNavigate("first"));
el<HTMLButtonElement>("btn-prev").addEventListener("click", () => reviewNavigate("prev"));
el<HTMLButtonElement>("btn-next").addEventListener("click", () => reviewNavigate("next"));
el<HTMLButtonElement>("btn-current").addEventListener("click", () => reviewNavigate("last"));
reviewFirst.addEventListener("click", () => reviewNavigate("first"));
reviewPrev.addEventListener("click", () => reviewNavigate("prev"));
reviewNext.addEventListener("click", () => reviewNavigate("next"));
reviewLast.addEventListener("click", () => reviewNavigate("last"));
el<HTMLButtonElement>("btn-arrows").addEventListener("click", () => {
  showArrows = !showArrows;
  renderAll();
});
el<HTMLButtonElement>("btn-analysis").addEventListener("click", () => {
  showAnalysis = !showAnalysis;
  renderAll();
});
el<HTMLButtonElement>("btn-history").addEventListener("click", () => {
  showHistory = !showHistory;
  renderAll();
});
el<HTMLButtonElement>("btn-exit-preview").addEventListener("click", () => {
  exitPreview();
  renderAll();
  void requestAnalysis();
});

promotionModal.querySelectorAll<HTMLButtonElement>("[data-promo]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!promotionTarget) return;
    const uci = `${promotionTarget.from}${promotionTarget.to}${button.dataset.promo}`;
    promotionModal.hidden = true;
    promotionTarget = null;
    commitMove(uci);
  });
});
promotionModal.addEventListener("click", (event) => {
  if (event.target === promotionModal) {
    promotionModal.hidden = true;
    promotionTarget = null;
  }
});

/**
 * TEMPORARY diagnostic overlay, enabled only with `?diag=1`.
 * Shows the real state of the four navigation buttons and the board. Remove
 * this block after the on-phone reproduction is confirmed.
 */
function initDiagnostics(): void {
  let query = "";
  try {
    query = new URLSearchParams(window.location.search).toString();
  } catch {
    // Non-browser harness.
  }
  if (!query.includes("diag")) return;
  const panel = document.createElement("div");
  panel.id = "diag-panel";
  Object.assign(panel.style, {
    position: "fixed", bottom: "6px", left: "6px", right: "6px",
    zIndex: "9999", maxHeight: "46vh", overflow: "auto",
    background: "rgba(0,0,0,.92)", color: "#7fef9f", padding: "8px",
    font: "10px/1.35 monospace", whiteSpace: "pre-wrap", direction: "ltr",
    border: "1px solid #3f6", borderRadius: "6px",
  });
  document.body.appendChild(panel);
  const refresh = (): void => {
    const snapshot = game.snapshot();
    const buttons = ["btn-start", "btn-prev", "btn-next", "btn-current"].map((id) => {
      const node = el<HTMLButtonElement>(id);
      let style: { pointerEvents?: string; visibility?: string; opacity?: string; rect?: string; hit?: string } = {};
      try {
        const computed = window.getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        style = {
          pointerEvents: computed.pointerEvents,
          visibility: computed.visibility,
          opacity: computed.opacity,
          rect: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
          hit: hit ? `${hit.tagName}#${hit.id || "-"}` : "none",
        };
      } catch {
        // Harness without layout APIs.
      }
      return {
        id,
        disabled: node.disabled,
        hidden: node.hidden,
        ariaDisabled: node.getAttribute("aria-disabled"),
        ...style,
      };
    });
    panel.textContent = JSON.stringify(
      {
        playEnabled, playGame: Boolean(playGame), activeGameId,
        inPreview: Boolean(previewFen), locked: isPlayView(),
        cursor: snapshot.cursor, moveCount: snapshot.moves.length,
        playerColor, savedBoardOrientation,
        flipped: boardColumn.classList.contains("flipped"),
        nav: buttons,
      },
      null,
      1,
    );
  };
  refresh();
  window.setInterval(refresh, 500);
}

function openSaveModal(): void {
  saveName.value = currentSavedName ?? "";
  saveModal.hidden = false;
}

function openRenameModal(id: string): void {
  const item = savedGames.find((candidate) => candidate.id === id);
  if (!item) return;
  pendingRenameId = id;
  renameInput.value = displayGameName(item.name, item.createdAt);
  renameModal.hidden = false;
}

async function confirmRename(): Promise<void> {
  const id = pendingRenameId;
  if (!id) return;
  pendingRenameId = null;
  renameModal.hidden = true;
  try {
    const response = await api.renameGame(id, renameInput.value);
    const data = (await response.json()) as {
      ok: boolean;
      error?: string;
      game?: SavedGameRecord;
    };
    if (!response.ok || !data.ok || !data.game) {
      throw new Error(data.error ?? "تغییر نام بازی ناموفق بود.");
    }
    if (activeGameId === id || playGameId === id) {
      currentSavedName = displayGameName(data.game.name, data.game.createdAt);
    }
    await loadSavedGames();
    showSavedMessage("نام بازی بهروزرسانی شد.");
  } catch (error) {
    showSavedMessage(
      `تغییر نام بازی ناموفق بود: ${error instanceof Error ? error.message : error}`,
      true,
    );
  }
}

el<HTMLButtonElement>("btn-save-game").addEventListener("click", openSaveModal);
btnSaveBoard.addEventListener("click", openSaveModal);
el<HTMLButtonElement>("btn-save-cancel").addEventListener("click", () => {
  saveModal.hidden = true;
});
el<HTMLButtonElement>("btn-save-confirm").addEventListener("click", () => {
  void saveCurrentGame();
});
btnRenameConfirm.addEventListener("click", () => {
  void confirmRename();
});
btnRenameCancel.addEventListener("click", () => {
  pendingRenameId = null;
  renameModal.hidden = true;
});
renameModal.addEventListener("click", (event) => {
  if (event.target === renameModal) {
    pendingRenameId = null;
    renameModal.hidden = true;
  }
});
saveModal.addEventListener("click", (event) => {
  if (event.target === saveModal) saveModal.hidden = true;
});

savedList.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-action]");
  const id = button?.dataset.id;
  if (!button || !id) return;
  if (button.dataset.action === "open") void openSavedGame(id);
  else if (button.dataset.action === "resume") void resumeSavedGame(id);
  else if (button.dataset.action === "rename") openRenameModal(id);
  else if (button.dataset.action === "export") void exportGame(id);
  else if (button.dataset.action === "delete") requestDelete(id);
});
pgnFile.addEventListener("change", () => {
  void importPgnFile();
});

el<HTMLButtonElement>("btn-confirm-no").addEventListener("click", () => {
  confirmModal.hidden = true;
  pendingDeleteId = null;
});
el<HTMLButtonElement>("btn-confirm-yes").addEventListener("click", () => {
  void confirmDelete();
});
confirmModal.addEventListener("click", (event) => {
  if (event.target === confirmModal) {
    confirmModal.hidden = true;
    pendingDeleteId = null;
  }
});

updateTimeControlUi();
applyBoardSkin();
gameAnalysisModeSelect.value = gameAnalysisMode;
renderAll();
initDiagnostics();
startClockTicker();
void loadSavedGames();
void checkEngineStatus();
void refreshWakeLockStatus();
void requestAnalysis();

// Progressive Web App: register the local service worker for offline UI.
// Registration failures (unsupported browser, non-secure context) are harmless.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => {
      // The app stays fully functional without the service worker.
    });
  });
}

