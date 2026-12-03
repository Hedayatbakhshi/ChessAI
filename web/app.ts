import {
  Chess,
  ChessGame,
  STANDARD_FEN,
  uciToDescriptor,
} from "../src/chess/browser";
import type { GameSnapshot, MoveRecord, Side } from "../src/chess/browser";
import {
  alignClockSide,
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
import { navigationDisabled } from "../src/shared/navigation";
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
  normalizePlayerColor,
} from "../src/shared/orientation";
import type {
  AnalysisMode,
  AnalysisProgress,
  GameAnalysisResult,
  MoveAnalysis,
  PgnPayload,
  SavedClockSettings,
  SavedGameRecord,
  SavedGameSummary,
} from "../src/shared/types";
import { h, render } from "preact";
import { Board, type BoardArrow } from "./components/Board";
import { EvalBar } from "./components/EvalBar";
import { MoveList } from "./components/MoveList";
import { PlayerBar } from "./components/PlayerBar";
import { SideNav } from "./components/SideNav";
import { SideTabs } from "./components/SideTabs";
import { StatusLine } from "./components/StatusLine";
import { Toolbar } from "./components/Toolbar";
import {
  moveSoundsEnabled,
  playMoveSound,
  prepareMoveSound,
  setMoveSoundsEnabled,
} from "./moveSound";
import { isLightSquare } from "./boardPattern";
import {
  EMPTY_EVAL,
  engineEvalView,
  reviewedEvalView,
  scoreText,
  whiteScoreText,
  type EvalView,
} from "./evalView";
import { moveListRows } from "./moveListView";
import { buildEvalGraph } from "./evalGraph";
import { arrowGeometry, spreadArrowOffsets } from "./arrowGeometry";
import {
  premoveMoves,
  premoveUci,
  withSideToMove,
  type Premove,
} from "./premove";
import { detectOpening } from "../src/chess/openings";
import { moveKeyAction } from "./moveKeys";
import {
  applyStaticLanguage,
  persistLang,
  sideName as localizedSideName,
  storedLang,
  T,
  type Lang,
} from "./i18n";
import { translateMessage } from "./messageTranslations";
import { PIECE_LABELS } from "./pieceLabels";
import { qualityClass, qualityLabel } from "./quality";
import { SIDE_PANEL_IDS, type SideTab } from "./sideTabs";
import {
  clearSessionSnapshot,
  readSessionSnapshot,
  writeSessionSnapshot,
  type SessionClock,
  type SessionSnapshot,
  type SessionStorage,
} from "./sessionSnapshot";
import { statusView } from "./statusView";
import { toolbarView } from "./toolbarView";
import { boardViewModel, displayBoard, pieceAt } from "./boardViewModel";
import { createBoardSession, sessionOrientation } from "./session";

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
const sideColumn = el<HTMLElement>("side-column");
const sideTabsEl = el<HTMLElement>("side-tabs");
const sideNavEl = el<HTMLElement>("side-nav");
const statusEl = el<HTMLDivElement>("status");
const engineBadge = el<HTMLDivElement>("engine-badge");
const langSwitch = el<HTMLDivElement>("lang-switch");
const btnMenu = el<HTMLButtonElement>("btn-menu");
const appMenu = el<HTMLElement>("app-menu");
const btnTopSettings = el<HTMLButtonElement>("btn-top-settings");
const blackPlayer = el<HTMLDivElement>("player-black");
const whitePlayer = el<HTMLDivElement>("player-white");
const moveListEl = el<HTMLDivElement>("move-list");
const analysisBody = el<HTMLDivElement>("analysis-body");
const evalWrap = el<HTMLDivElement>("eval-wrap");
const previewBar = el<HTMLDivElement>("preview-bar");
const previewText = el<HTMLSpanElement>("preview-text");
const promotionModal = el<HTMLDivElement>("promotion-modal");
const reviewBar = el<HTMLDivElement>("review-bar");
const reviewInfo = el<HTMLSpanElement>("review-info");
const btnReviewNew = el<HTMLButtonElement>("btn-review-new");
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
const btnSetFen = document.getElementById("btn-set-fen") as HTMLButtonElement | null;
const fenModal = document.getElementById("fen-modal") as HTMLDivElement | null;
const fenInput = document.getElementById("fen-input") as HTMLTextAreaElement | null;
const fenError = document.getElementById("fen-error") as HTMLDivElement | null;
const btnFenLoad = document.getElementById("btn-fen-load") as HTMLButtonElement | null;
const btnFenCancel = document.getElementById("btn-fen-cancel") as HTMLButtonElement | null;
const settingPlayerColor = el<HTMLSelectElement>("setting-player-color");
const settingTargetColor = el<HTMLSelectElement>("setting-target-color");
const settingBoardSkin = el<HTMLSelectElement>("setting-board-skin");
const boardSkinPreview = el<HTMLDivElement>("board-skin-preview");
const settingCoordinates = document.getElementById(
  "setting-coordinates",
) as HTMLInputElement | null;
const settingLastMove = document.getElementById(
  "setting-last-move",
) as HTMLInputElement | null;
const settingPieceAnimations = document.getElementById(
  "setting-piece-animations",
) as HTMLInputElement | null;
const savedStats = document.getElementById("saved-stats") as HTMLDivElement | null;
const layoutSelect = document.getElementById("layout-select") as HTMLSelectElement | null;
const settingLayoutMode = document.getElementById(
  "setting-layout-mode",
) as HTMLSelectElement | null;
const settingTheme = document.getElementById(
  "setting-theme",
) as HTMLSelectElement | null;
const btnExitFocus = document.getElementById("btn-exit-focus") as HTMLButtonElement | null;
const playActions = document.getElementById("play-actions") as HTMLDivElement | null;
const btnPlayDraw = document.getElementById("btn-play-draw") as HTMLButtonElement | null;
const btnPlayResign = document.getElementById("btn-play-resign") as HTMLButtonElement | null;
const btnPlayRematch = document.getElementById("btn-play-rematch") as HTMLButtonElement | null;
const btnPlayHint = document.getElementById("btn-play-hint") as HTMLButtonElement | null;
const btnPlayTakeback = document.getElementById("btn-play-takeback") as HTMLButtonElement | null;
const settingPlayPremoves = el<HTMLInputElement>("setting-play-premoves");
const playPremoveField = el<HTMLLabelElement>("play-premove-field");
const targetFocusBadge = el<HTMLDivElement>("target-focus-badge");
const newGameTime = el<HTMLSelectElement>("new-game-time");
const newGameCustom = el<HTMLInputElement>("new-game-custom");
const newGameWhiteLevel = el<HTMLSelectElement>("new-game-white-level");
const newGameBlackLevel = el<HTMLSelectElement>("new-game-black-level");
const customTimeField = el<HTMLLabelElement>("custom-time-field");
const newGameIncrement = el<HTMLInputElement>("new-game-increment");
const timeControlSummary = el<HTMLParagraphElement>("time-control-summary");
const toolbarEl = el<HTMLElement>("toolbar");
const settingWakeLock = el<HTMLInputElement>("setting-wake-lock");
const settingMoveSounds = el<HTMLInputElement>("setting-move-sounds");
const btnTestMoveSound = el<HTMLButtonElement>("btn-test-move-sound");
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
const gameAnalysisOpening = document.getElementById(
  "game-analysis-opening",
) as HTMLDivElement | null;
const gameAnalysisGraph = document.getElementById(
  "game-analysis-graph",
) as HTMLDivElement | null;
const gameAnalysisCurrent = el<HTMLDivElement>("game-analysis-current");
const gameAnalysisMoves = el<HTMLDivElement>("game-analysis-moves");

const boardSession = createBoardSession();

/** Switch the sidebar to one pane; the old stack of six panels is gone. */
function applySideTab(tab: SideTab): void {
  activeSideTab = tab;
  for (const [id, panelId] of Object.entries(SIDE_PANEL_IDS) as [SideTab, string][]) {
    const panel = document.getElementById(panelId);
    if (panel) panel.hidden = id !== tab;
  }
  const select = (next: SideTab) => selectSideTab(next);
  render(h(SideTabs, { active: activeSideTab, onSelect: select, lang }), sideTabsEl);
  render(h(SideNav, { active: activeSideTab, onSelect: select, lang }), sideNavEl);
}

/** On phones the sidebar sits below the board; bring it into view on request. */
function focusSidePanel(): void {
  try {
    if (!window.matchMedia("(max-width: 960px)").matches) return;
    sideColumn.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch {
    // Harness or older WebView without matchMedia.
  }
}

function selectSideTab(tab: SideTab, scroll = false): void {
  applySideTab(tab);
  if (scroll) focusSidePanel();
  renderAll();
}

function renderLangSwitch(): void {
  langSwitch.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach((button) => {
    const active = button.dataset.lang === lang;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function applyLanguage(next: Lang): void {
  lang = next;
  persistLang(lang);
  applyStaticLanguage(lang);
  syncDefaultNames();
  renderLangSwitch();
  fillPlayLevelSelect(settingPlayPlayerLevel, playPlayerLevel);
  fillPlayLevelSelect(settingPlayOpponentLevel, playOpponentLevel);
  const whiteChoice = newGameWhiteLevel.value;
  const blackChoice = newGameBlackLevel.value;
  fillNewGameLevelSelect(newGameWhiteLevel);
  fillNewGameLevelSelect(newGameBlackLevel);
  newGameWhiteLevel.value = whiteChoice;
  newGameBlackLevel.value = blackChoice;
  updatePlayModeUi();
  updateTimeControlUi();
  renderWakeLockStatus();
  applySideTab(activeSideTab);
  renderAll();
  void checkEngineStatus();
}
let analysis: AnalysisState = null;
let analyzing = false;
let showArrows = true;
let lang: Lang = storedLang();
let activeSideTab: SideTab = "analysis";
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
  const orientation = sessionOrientation({ activeGameId, savedBoardOrientation, playerColor });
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
type BoardSkin =
  | "classic"
  | "wooden"
  | "tournament"
  | "ocean"
  | "slate"
  | "legacy";
const BOARD_SKINS: readonly BoardSkin[] = [
  "classic",
  "wooden",
  "tournament",
  "ocean",
  "slate",
  "legacy",
];

function storedBoardSkin(): BoardSkin {
  try {
    const raw = localStorage.getItem(BOARD_SKIN_KEY);
    return BOARD_SKINS.includes(raw as BoardSkin) ? (raw as BoardSkin) : "classic";
  } catch {
    return "classic";
  }
}
let boardSkin: BoardSkin = storedBoardSkin();

const COORDINATES_KEY = "chessai.showCoordinates";
const LAST_MOVE_KEY = "chessai.highlightLastMove";
const ANIMATIONS_KEY = "chessai.pieceAnimations";

function storedFlag(key: string, fallback = true): boolean {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : raw === "1";
  } catch {
    return fallback;
  }
}

let showCoordinates = storedFlag(COORDINATES_KEY);
let highlightLastMove = storedFlag(LAST_MOVE_KEY);
let pieceAnimations = storedFlag(ANIMATIONS_KEY);

function persistFlag(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // Optional preference.
  }
}

function applyBoardDisplay(): void {
  try {
    document.body.dataset.coordinates = showCoordinates ? "on" : "off";
    document.body.dataset.lastMove = highlightLastMove ? "on" : "off";
    document.body.dataset.pieceAnimations = pieceAnimations ? "on" : "off";
  } catch {
    // Non-DOM harness.
  }
  if (settingCoordinates) settingCoordinates.checked = showCoordinates;
  if (settingLastMove) settingLastMove.checked = highlightLastMove;
  if (settingPieceAnimations) settingPieceAnimations.checked = pieceAnimations;
}

const LAYOUT_KEY = "chessai.layoutMode";
type LayoutMode = "standard" | "compact" | "theater";
const LAYOUT_MODES: readonly LayoutMode[] = ["standard", "compact", "theater"];

function storedLayoutMode(): LayoutMode {
  try {
    const raw = localStorage.getItem(LAYOUT_KEY);
    return LAYOUT_MODES.includes(raw as LayoutMode) ? (raw as LayoutMode) : "standard";
  } catch {
    return "standard";
  }
}

let layoutMode: LayoutMode = storedLayoutMode();
/** Mode restored by the floating exit button / Escape. */
let layoutBeforeTheater: Exclude<LayoutMode, "theater"> =
  layoutMode === "compact" ? "compact" : "standard";

function applyLayoutMode(mode: LayoutMode, persist = true): void {
  if (mode === "theater" && layoutMode !== "theater") {
    layoutBeforeTheater = layoutMode === "compact" ? "compact" : "standard";
  }
  if (mode !== "theater") layoutBeforeTheater = mode;
  layoutMode = mode;
  try {
    document.body.dataset.layout = mode;
  } catch {
    // Non-DOM harness.
  }
  if (layoutSelect) layoutSelect.value = mode;
  if (settingLayoutMode) settingLayoutMode.value = mode;
  if (persist) {
    try {
      localStorage.setItem(LAYOUT_KEY, mode);
    } catch {
      // Optional preference; the in-memory mode still works.
    }
  }
}

const THEME_KEY = "chessai.theme";
type ThemeMode = "system" | "light" | "dark";
type ResolvedTheme = Exclude<ThemeMode, "system">;
const THEME_MODES: readonly ThemeMode[] = ["system", "light", "dark"];
const LIGHT_THEME_QUERY = "(prefers-color-scheme: light)";
const THEME_META: Record<ResolvedTheme, { color: string; scheme: string }> = {
  light: { color: "#f5f6fa", scheme: "light" },
  dark: { color: "#0b0d10", scheme: "dark" },
};

function storedTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    return THEME_MODES.includes(raw as ThemeMode) ? (raw as ThemeMode) : "system";
  } catch {
    return "system";
  }
}

function systemPrefersLight(): boolean {
  try {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia(LIGHT_THEME_QUERY).matches
    );
  } catch {
    return false;
  }
}

let themeMode: ThemeMode = storedTheme();

/** Apply the resolved palette; `data-theme` on <html> drives the CSS overrides. */
function applyTheme(mode: ThemeMode = themeMode, persist = true): void {
  themeMode = mode;
  const resolved: ResolvedTheme =
    mode === "light" || (mode === "system" && systemPrefersLight())
      ? "light"
      : "dark";
  try {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((node) => {
      node.content = THEME_META[resolved].color;
    });
    document.querySelectorAll<HTMLMetaElement>('meta[name="color-scheme"]').forEach((node) => {
      node.content = THEME_META[resolved].scheme;
    });
  } catch {
    // Non-DOM harness.
  }
  if (settingTheme) settingTheme.value = mode;
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch {
      // Optional preference; the in-memory choice still works.
    }
  }
}

// Follow the OS while "system" is selected. addListener is the Chrome 61 path.
try {
  if (typeof window.matchMedia === "function") {
    const query = window.matchMedia(LIGHT_THEME_QUERY);
    const onSystemChange = () => {
      if (themeMode === "system") applyTheme("system", false);
    };
    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", onSystemChange);
    } else {
      query.addListener(onSystemChange);
    }
  }
} catch {
  // Older WebView without media-query listeners: the saved mode still applies.
}

function pieceSrc(color: Side, type: string): string {
  // The colour-only themes reuse the classic Staunton pieces.
  const folder =
    boardSkin === "legacy" ? "pieces"
      : boardSkin === "tournament" || boardSkin === "ocean"
        ? "skins/classic"
        : boardSkin === "slate"
          ? "skins/outline"
          : `skins/${boardSkin}`;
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
/** Read-only clone used when browsing a live play game's history. */
let playReviewGame: ChessGame | null = null;
/** Local outcome for resign/draw; the game store is separate from the PGN. */
let playOutcome: "resign" | "draw" | null = null;
let playResignedBy: Side | null = null;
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
const PREMOVES_KEY = "chessai.play.premoves";
let playPremovesEnabled = storedFlag(PREMOVES_KEY);
/** Queued while the engine is thinking; re-validated on the human's turn. */
let premove: Premove | null = null;

function updatePlayModeUi(): void {
  settingPlayMode.value = playMode;
  playHumanColorField.hidden = playMode === "pvp";
  settingPlayHumanColor.hidden = playMode === "pvp";
  playPlayerLevelLabel.textContent =
    playMode === "pvp"
      ? T(lang, "قدرت مهره سفید (سطح هدف تقریبی)", "White strength (approximate target)")
      : T(lang, "قدرت بازیکن (سطح هدف تقریبی)", "Player strength (approximate target)");
  playOpponentLevelLabel.textContent =
    playMode === "pvp"
      ? T(lang, "قدرت مهره سیاه (سطح هدف تقریبی)", "Black strength (approximate target)")
      : T(lang, "قدرت حریف (سطح هدف تقریبی)", "Opponent strength (approximate target)");
  settingPlayPremoves.checked = playPremovesEnabled;
  // Premoves only exist while waiting for the engine; PvP has no wait.
  playPremoveField.hidden = playMode === "pvp";
}
let playBusy = false;
let playPolling = false;
let playTimer: number | null = null;
let playSeq = 0;
let playAutoApply = false;
let playArrows: string[] = [];
/** Position the current play arrows were searched for, so they never outlive it. */
let playArrowFen: string | null = null;
let playMessage = "";
/** The current search is an explicit full-strength hint, not a suggestion. */
let playHintMode = false;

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

function playLevelTier(level: PlayLevel): string {
  if (level === "max") {
    return T(lang, "حداکثر قدرت Stockfish", "Maximum Stockfish strength");
  }
  if (level < 800) return T(lang, "مبتدی", "Beginner");
  if (level < 1200) return T(lang, "نوآموز", "Novice");
  if (level < 1600) return T(lang, "باشگاهی", "Club");
  if (level < 2000) return T(lang, "متوسط", "Intermediate");
  if (level < 2400) return T(lang, "پیشرفته", "Advanced");
  return T(lang, "استاد", "Master");
}

function playLevelOption(level: PlayLevel): string {
  if (level === "max") {
    return `<option value="max">${playLevelTier(level)}</option>`;
  }
  return `<option value="${level}">${playLevelTier(level)} · ${westernDigits(level)}</option>`;
}

function fillPlayLevelSelect(select: HTMLSelectElement, value: PlayLevel): void {
  select.innerHTML = [...PLAY_LEVELS].map(playLevelOption).join("");
  select.value = String(value);
}

function fillNewGameLevelSelect(select: HTMLSelectElement): void {
  select.innerHTML =
    `<option value="current">${T(lang, "حفظ تنظیم فعلی", "Keep current setting")}</option>` +
    [...PLAY_LEVELS].map(playLevelOption).join("");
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

/**
 * Plies a takeback must discard: one move in PvP, and in PvE everything back
 * to (and including) the human's last move, so the engine's reply goes too.
 * Returns 0 when the human has not moved yet (e.g. Black after 1.e4).
 */
function takebackPlies(): number {
  if (!playGame) return 0;
  const moves = playGame.getHistory();
  if (moves.length === 0) return 0;
  if (playMode === "pvp") return 1;
  for (let index = moves.length - 1; index >= 0; index--) {
    if (moves[index]!.color === playHumanColor) return moves.length - index;
  }
  return 0;
}

function playHasFinished(): boolean {
  if (!playGame || playReviewGame || playOutcome || clockWinner) return true;
  return playGame.snapshot().isGameOver;
}

/** A hint only makes sense on a human turn in a live, unfinished game. */
function playCanHint(): boolean {
  if (!playGame || playHasFinished()) return false;
  const turn = playGame.snapshot().turn;
  return playMode === "pvp" || turn === playHumanColor;
}

/** True only while the human is waiting for the engine's reply. */
function premoveAllowed(): boolean {
  if (!playEnabled || !playGame || !playPremovesEnabled) return false;
  if (playMode !== "ai" || playReviewGame || playOutcome || clockWinner) return false;
  if (boardSession.previewFen) return false;
  const snapshot = playGame.snapshot();
  return !snapshot.isGameOver && snapshot.turn !== playHumanColor;
}

function premoveSan(): string {
  if (!premove) return "";
  const view = playGame
    ? withSideToMove(playGame.getFen(), playHumanColor)
    : null;
  const uci = view ? premoveUci(view, premove.from, premove.to) : null;
  if (!view || !uci) return `${premove.from}–${premove.to}`;
  try {
    return new Chess(view).move(uciToDescriptor(uci) as never).san;
  } catch {
    return `${premove.from}–${premove.to}`;
  }
}

/** Drop the queued premove without touching the game or clock. */
function cancelPremove(): boolean {
  if (!premove) return false;
  premove = null;
  clearSelection();
  playMessage = T(lang, "پیش‌حرکت لغو شد.", "Premove cancelled.");
  return true;
}

/** Queue a premove if it is legal in the speculative (human-to-move) view. */
function queuePremove(from: string, to: string): boolean {
  if (!playGame) return false;
  const view = withSideToMove(playGame.getFen(), playHumanColor);
  if (!view || !premoveUci(view, from, to)) return false;
  premove = { from, to };
  clearSelection();
  playMessage = T(lang, "پیش‌حرکت ثبت شد.", "Premove queued.");
  return true;
}

/** Board clicks while the engine is thinking queue or clear a premove. */
function handlePremoveClick(square: string): void {
  const live = playGame;
  if (!live) return;
  // Tapping the queued destination again cancels it.
  if (premove && premove.to === square && cancelPremove()) {
    renderPlayAll();
    return;
  }
  const selected = boardSession.selected;
  if (selected && queuePremove(selected, square)) {
    renderPlayAll();
    return;
  }
  const piece = pieceAt(live.getBoard(), square);
  if (piece && piece.color === playHumanColor) {
    premove = null;
    boardSession.select(
      square,
      premoveMoves(live.getFen(), playHumanColor, square),
    );
    renderPlayAll();
    return;
  }
  if (premove) {
    premove = null;
    playMessage = T(lang, "پیش‌حرکت لغو شد.", "Premove cancelled.");
  }
  clearSelection();
  renderPlayAll();
}

/**
 * Apply the queued premove after the engine moved. chess.js re-checks it in
 * the real position; the opponent's move may have refuted or captured it.
 */
function applyQueuedPremove(): boolean {
  const queued = premove;
  premove = null;
  if (!queued || !playGame || playOutcome || clockWinner) return false;
  const snapshot = playGame.snapshot();
  if (snapshot.isGameOver || snapshot.turn !== playHumanColor) return false;
  const uci = premoveUci(playGame.getFen(), queued.from, queued.to);
  if (!uci) {
    playMessage = T(
      lang,
      "پیش‌حرکت ممکن نبود و حذف شد.",
      "The premove was not possible and was discarded.",
    );
    return false;
  }
  const mover = snapshot.turn;
  const applied = playGame.playMove(uci);
  if (!applied.ok) return false;
  animateCapture(applied.move);
  playMoveSound(applied.move.isCapture);
  applyPlayClockForMove(mover);
  playArrows = [];
  clearSelection();
  exitPreview();
  return true;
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
/** Set once startup restore (or its rejection) has completed. */
let sessionReady = false;
let sessionSaveTimer: ReturnType<typeof setTimeout> | null = null;
let lastSessionPayload: string | null = null;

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

function colorText(side: Side): string {
  return localizedSideName(lang, side);
}

function focusAdviceText(verdict: FocusVerdict): string {
  if (lang === "fa") return focusAdvice(verdict);
  switch (verdict) {
    case "winning":
      return "Winning path according to Stockfish";
    case "advantage":
      return "Slight edge; best available continuation";
    case "balanced":
      return "Equal position; keep balance and look for chances";
    case "hard":
      return "Difficult position; fight for the best comeback";
    case "lost":
      return "No win found against optimal engine play";
    case "mate-for":
      return "Mate for the target color";
    case "mate-against":
      return "Mate threat; best defense required";
  }
}

function focusScoreFor(score: Score, sideToMove: Side, target: Side): string {
  if (lang === "fa") return focusScoreText(score, sideToMove, target);
  const value = focusValue(score, sideToMove, target);
  if (score.kind === "mate") {
    const plies = Math.max(1, Math.abs(score.value));
    return `Mate in ${plies} plies — ${value > 0 ? "for" : "against"} target`;
  }
  return `${value > 0 ? "+" : ""}${(value / 100).toFixed(2)}`;
}

/** Translate controller/server text at the presentation boundary. */
function localizeMessage(text: string): string {
  return translateMessage(text, lang);
}

function formatSavedDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-GB", {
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

function syncDefaultNames(): void {
  if (["", "سفید", "White"].includes(saveWhite.value.trim())) {
    saveWhite.value = T(lang, "سفید", "White");
  }
  if (["", "سیاه", "Black"].includes(saveBlack.value.trim())) {
    saveBlack.value = T(lang, "سیاه", "Black");
  }
}

function currentNames(): { white: string; black: string } {
  const active = savedGames.find((item) => item.id === activeGameId);
  return {
    white: active?.white || saveWhite.value.trim() || T(lang, "سفید", "White"),
    black: active?.black || saveBlack.value.trim() || T(lang, "سیاه", "Black"),
  };
}

function reviewText(snapshot: GameSnapshot): string {
  const active = savedGames.find((item) => item.id === activeGameId);
  const ply = snapshot.cursor;
  const move = ply > 0 ? snapshot.moves[ply - 1] : null;
  const moveLabel = move
    ? `${westernDigits(Math.ceil(ply / 2))}${ply % 2 === 1 ? "." : "..."} ${move.san}`
    : T(lang, "ابتدای بازی", "Start of game");
  const prefix = active
    ? T(
        lang,
        `بازبینی: ${active.white} – ${active.black} · ${active.result}`,
        `Review: ${active.white} – ${active.black} · ${active.result}`,
      )
    : T(lang, "بازبینی PGN", "PGN review");
  return T(
    lang,
    `${prefix} · ${moveLabel} · حرکت ${westernDigits(ply)} از ${westernDigits(snapshot.moves.length)}`,
    `${prefix} · ${moveLabel} · Move ${westernDigits(ply)} of ${westernDigits(snapshot.moves.length)}`,
  );
}

function showSavedMessage(text: string, isError = false): void {
  savedMessage.textContent = localizeMessage(text);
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

function showGameAnalysisMessage(text: string, isError = false): void {
  gameAnalysisMessage.textContent = localizeMessage(text);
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

function clearSelection(): void {
  boardSession.clearSelection();
}

function exitPreview(): void {
  boardSession.exitPreview();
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
    !boardSession.previewFen &&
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
  timeControlSummary.textContent = T(
    lang,
    `${westernDigits(Math.round(config.initialSeconds / 60))} دقیقه + ${westernDigits(config.incrementSeconds)} ثانیه`,
    `${westernDigits(Math.round(config.initialSeconds / 60))} min + ${westernDigits(config.incrementSeconds)} sec`,
  );
}

type WakeLockView = { available: boolean; held: boolean; detail: string };

function renderWakeLockStatus(view?: WakeLockView | null): void {
  if (view) {
    wakeLockHeld = view.held;
    wakeLockDetail = view.detail;
  }
  settingWakeLock.checked = wakeLockEnabled;
  const detail = localizeMessage(wakeLockDetail);
  wakeLockStatus.textContent = wakeLockEnabled
    ? detail
    : T(lang, `غیرفعال — ${detail}`, `Disabled — ${detail}`);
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
      ? T(lang, "کیش و مات", "Checkmate")
      : snapshot.inCheck && turn === side
        ? T(lang, "کیش", "Check")
        : "";

  const names = currentNames();
  blackPlayer.classList.toggle("active", turn === "b" && !boardSession.previewFen);
  whitePlayer.classList.toggle("active", turn === "w" && !boardSession.previewFen);
  for (const [host, side, name] of [
    [blackPlayer, "b", names.black],
    [whitePlayer, "w", names.white],
  ] as const) {
    render(
      h(PlayerBar, {
        side,
        name: westernDigits(name),
        clock: clockText(side),
        state: statusFor(side),
        sideLabel:
          snapshot.turn === side
            ? T(lang, "نوبت این مهره", "To move")
            : localizedSideName(lang, side),
      }),
      host,
    );
  }
  updateClockLabels();
}

function renderStatus(snapshot: GameSnapshot): void {
  const view = statusView({
    preview: boardSession.previewFen !== null,
    previewTitle: boardSession.previewTitle,
    clockWinner,
    turn: snapshot.turn,
    status: snapshot.status,
    lang,
  });
  statusEl.className = view.className;
  render(h(StatusLine, { text: view.text }), statusEl);
}

type UserArrow = { from: string; to: string };
let userArrows: UserArrow[] = [];
let userArrowFen: string | null = null;

function clearUserArrows(): void {
  userArrows = [];
  userArrowFen = null;
}

function renderUserArrows(fen: string): BoardArrow[] {
  if (userArrowFen !== null && userArrowFen !== fen) clearUserArrows();
  if (!showArrows || boardSession.previewFen) return [];
  return userArrows.map((arrow, index) =>
    boardArrow(arrow.from, arrow.to, "#f59e0b", `user-arrow-${index}`),
  );
}

/** A left click on the board dismisses the arrows the user drew with right-drag. */
function dismissUserArrows(): void {
  if (userArrows.length === 0) return;
  clearUserArrows();
  renderAll();
}

function markPremoveSquares(): void {
  if (!premove) return;
  boardEl
    .querySelector<HTMLElement>(`[data-square="${premove.from}"]`)
    ?.classList.add("premove-from");
  boardEl
    .querySelector<HTMLElement>(`[data-square="${premove.to}"]`)
    ?.classList.add("premove-to");
}

function renderBoard(snapshot: GameSnapshot, overlayArrows?: BoardArrow[]): void {
  const displayGame = playEnabled ? playReviewGame ?? playGame ?? game : game;
  const squares = boardViewModel({
    board: displayBoard(displayGame, boardSession.previewFen),
    playerColor,
    selected: boardSession.selected,
    targets: boardSession.targets,
    preview: boardSession.previewFen !== null,
    currentMove:
      snapshot.currentMoveIndex >= 0 ? snapshot.moves[snapshot.currentMoveIndex] ?? null : null,
    inCheck: snapshot.inCheck,
    turn: snapshot.turn,
  });

  render(
    h(Board, {
      squares,
      pieceSrc,
      arrows: [
        ...(overlayArrows ?? renderArrows(snapshot)),
        ...renderUserArrows(snapshot.fen),
      ],
    }),
    boardEl,
  );
  markPremoveSquares();
}

function boardArrow(
  from: string,
  to: string,
  color: string,
  marker: string,
  offset = 0,
): BoardArrow {
  return {
    ...arrowGeometry(from, to, playerColor, offset),
    color,
    marker,
  };
}

function renderArrows(snapshot: GameSnapshot): BoardArrow[] {
  if (!showArrows || boardSession.previewFen || !analysis?.ok) return [];

  // Only the current position's live MultiPV lines may produce arrows.
  const moves = analysisArrowMoves(
    analysis.lines,
    snapshot.fen,
    analysis.fen,
  );
  if (moves.length === 0) return [];

  const colors = ["#4ade80", "#facc15", "#60a5fa"];
  const offsets = spreadArrowOffsets(moves, playerColor);
  return moves.map((move, i) =>
    boardArrow(
      move.slice(0, 2),
      move.slice(2, 4),
      colors[i]!,
      `arrow-${i}`,
      offsets[i] ?? 0,
    ),
  );
}

function renderMoveList(snapshot: GameSnapshot): void {
  render(
    h(MoveList, {
      rows: moveListRows(snapshot.moves, snapshot.cursor, gameAnalysisResult),
      lang,
    }),
    moveListEl,
  );
}

function renderEval(snapshot: GameSnapshot): void {
  const candidate =
    gameAnalysisResult && !boardSession.previewFen && snapshot.cursor > 0
      ? gameAnalysisResult.moves[snapshot.cursor - 1]
      : undefined;
  // A stored analysis may belong to an older branch of the same game. Only
  // trust its evaluation when the position actually matches the board.
  const reviewed = candidate?.afterFen === snapshot.fen ? candidate : undefined;
  let view: EvalView;
  if (reviewed) {
    view = reviewedEvalView(reviewed.afterWhite);
  } else if (!analysis || !analysis.ok || analysis.lines.length === 0) {
    view = EMPTY_EVAL;
  } else {
    // Use the analysed position's side to move: during PV preview it differs
    // from the board currently displayed.
    const sideToMove = new Chess(analysis.fen ?? snapshot.fen).turn() as "w" | "b";
    view = engineEvalView(analysis.lines[0]!.score, sideToMove);
  }
  render(h(EvalBar, view), evalWrap);
}

function renderAnalysis(snapshot: GameSnapshot): void {
  renderEval(snapshot);

  if (analyzing) {
    analysisBody.innerHTML = `<div class="analyzing"><span class="spinner"></span> ${T(lang, "در حال تحلیل با Stockfish…", "Analyzing with Stockfish…")}</div>`;
    return;
  }
  if (!analysis) {
    analysisBody.innerHTML = `<div class="empty">${T(lang, "برای شروع تحلیل، یک حرکت ثبت کنید.", "Make a move to start analysis.")}</div>`;
    return;
  }
  if (!analysis.ok) {
    analysisBody.innerHTML = `<div class="engine-error"><strong>${T(lang, "خطای موتور", "Engine error")}</strong><p>${escapeHtml(localizeMessage(analysis.error))}</p></div>`;
    return;
  }
  if (analysis.lines.length === 0) {
    analysisBody.innerHTML = `<div class="empty">${T(lang, "پاسخی از موتور دریافت نشد.", "No response from the engine.")}</div>`;
    return;
  }

  const baseFen = analysis.fen ?? game.getFen();
  const sideToMove = new Chess(baseFen).turn() as "w" | "b";
  const best = analysis.lines[0]!;
  const labels = [
    T(lang, "بهترین حرکت", "Best move"),
    T(lang, "پیشنهاد دوم", "Second best"),
    T(lang, "پیشنهاد سوم", "Third best"),
  ];
  const colors = ["green", "blue", "yellow"];
  const targetTurn = sideToMove === targetColor;

  const cards = analysis.lines
    .slice(0, 3)
    .map((line, index) => {
      const first = line.pv[0] ?? analysis.bestmove ?? "—";
      const san = uciToSan(baseFen, line.pv);
      const score = scoreText(line.score, sideToMove);
      return `<button class="suggestion ${colors[index]}" data-pv="${line.pv.join(" ")}">
        <span class="rank-dot">${index === 0 ? "✓" : ""}</span>
        <span class="suggestion-main">
          <span class="pv">${san || first}</span>
          <span class="suggestion-meta">${labels[index]} · ${T(lang, "عمق", "depth")} ${line.depth}</span>
        </span>
        <span class="score">${score.white}</span>
      </button>`;
    })
    .join("");

  const liveOpening = detectOpening(game.getHistory());
  analysisBody.innerHTML = `
    ${liveOpening ? `<div class="opening-line">${T(lang, "افتتاحیه", "Opening")}: ${escapeHtml(liveOpening.name)} (${liveOpening.eco})</div>` : ""}
    ${targetTurn ? "" : `<div class="focus-note" data-target="${targetColor}">${T(lang, "نوبت حریف", "Opponent to move")}</div>`}
    <div class="analysis-summary">
      <div><span class="label">${T(lang, "ارزیابی", "Evaluation")}</span><strong>${scoreText(best.score, sideToMove).white}</strong></div>
      <div><span class="label">${T(lang, "عمق", "Depth")}</span><strong>${analysis.depth}</strong></div>
      <div><span class="label">${T(lang, "خطوط", "Lines")}</span><strong>${analysis.lines.length}</strong></div>
      <div><span class="label">${T(lang, "زمان", "Time")}</span><strong>${analysis.elapsedMs}ms</strong></div>
    </div>
    <div class="suggestions">${cards}</div>`;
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
    gameAnalysisProgressText.textContent = T(
      lang,
      `بررسی حرکت ${westernDigits(progress.processed)} از ${westernDigits(progress.total)}`,
      `Checking move ${westernDigits(progress.processed)} of ${westernDigits(progress.total)}`,
    );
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
    gameAnalysisSummary.innerHTML = `<div class="saved-empty">${T(lang, "هنوز تحلیلی برای این بازی وجود ندارد.", "This game has not been analyzed yet.")}</div>`;
    if (gameAnalysisOpening) gameAnalysisOpening.textContent = "";
    if (gameAnalysisGraph) gameAnalysisGraph.innerHTML = "";
    gameAnalysisCurrent.innerHTML = "";
    gameAnalysisMoves.innerHTML = "";
    return;
  }

  const s = result.summary;
  gameAnalysisSummary.innerHTML = [
    summaryCell(T(lang, "تحلیلشده", "Analyzed"), westernDigits(s.analyzedMoves)),
    summaryCell(T(lang, "بهترین/عالی", "Best/Excellent"), westernDigits(s.bestOrExcellent)),
    summaryCell(T(lang, "خوب", "Good"), westernDigits(s.good)),
    summaryCell(T(lang, "نادقیق", "Inaccuracies"), westernDigits(s.inaccuracies)),
    summaryCell(T(lang, "اشتباه", "Mistakes"), westernDigits(s.mistakes)),
    summaryCell(T(lang, "اشتباه بزرگ", "Blunders"), westernDigits(s.blunders)),
    summaryCell(T(lang, "فرصت برد", "Missed wins"), westernDigits(s.missedWins)),
    summaryCell(T(lang, "دقت سفید", "White accuracy"), `${westernDigits(s.accuracyWhite.toFixed(1))}%`),
    summaryCell(T(lang, "دقت سیاه", "Black accuracy"), `${westernDigits(s.accuracyBlack.toFixed(1))}%`),
  ].join("");

  const opening = detectOpening(result.moves);
  if (gameAnalysisOpening) {
    gameAnalysisOpening.textContent = opening
      ? `${T(lang, "افتتاحیه", "Opening")}: ${opening.name} (${opening.eco})`
      : "";
  }

  if (gameAnalysisGraph) {
    const graph = buildEvalGraph(result.moves);
    if (!graph) {
      gameAnalysisGraph.innerHTML = "";
    } else {
      const step = 100 / result.moves.length;
      const cursor =
        graph.points.find((point) => point.ply === snapshot.cursor) ?? graph.points[0]!;
      const finalScore = result.moves[result.moves.length - 1]!.afterWhite;
      gameAnalysisGraph.innerHTML = `
        <div class="eval-graph-head">
          <span>${T(lang, "نمودار ارزیابی", "Evaluation graph")}</span>
          <strong dir="ltr">${whiteScoreText(finalScore)}</strong>
        </div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img"
          aria-label="${T(lang, "نمودار ارزیابی بازی", "Game evaluation graph")}">
          <line class="eval-zero" x1="0" y1="50" x2="100" y2="50"/>
          <path class="eval-area" d="${graph.area}"/>
          <polyline class="eval-line" points="${graph.polyline}"/>
          <line class="eval-cursor" x1="${cursor.x}" y1="0" x2="${cursor.x}" y2="100"/>
          ${graph.points
            .slice(1)
            .map(
              (point) =>
                `<circle class="eval-dot" cx="${point.x}" cy="${point.y}" r="0.9"/>`,
            )
            .join("")}
          ${graph.points
            .slice(1)
            .map((point) => {
              const x = Math.max(0, point.x - step / 2);
              return `<rect class="eval-hit" data-graph-ply="${point.ply}" x="${x}" y="0" width="${step}" height="100"/>`;
            })
            .join("")}
        </svg>`;
    }
  }

  const analyzed = snapshot.cursor > 0 ? result.moves[snapshot.cursor - 1] : undefined;
  if (!analyzed) {
    gameAnalysisCurrent.innerHTML =
      `<div class="analysis-detail">${T(lang, "برای دیدن جزئیات هر حرکت، از تاریخچه یا دکمههای بازبینی استفاده کنید.", "Use the move list or the review buttons to inspect a move.")}</div>`;
  } else {
    gameAnalysisCurrent.innerHTML = renderAnalyzedMove(analyzed);
  }

  gameAnalysisMoves.innerHTML = result.moves
    .map((item) => {
      const current = item.ply === snapshot.cursor ? "current" : "";
      const focused = item.color === targetColor ? "focus-target" : "";
      const mistake = isTargetMistake(item, targetColor) ? "focus-mistake" : "";
      return `<button type="button" class="analysis-move ${qualityClass(item.quality)} ${current} ${focused} ${mistake}"
        data-analysis-ply="${item.ply}" title="${qualityLabel(item.quality, lang)}">${westernDigits(item.ply)}</button>`;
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
    text: focusScoreFor(raw, sideToMove, targetColor),
  };
}

function renderAnalyzedMove(move: MoveAnalysis): string {
  const pv = move.bestPv.length > 0 ? move.bestPv : move.bestMove ? [move.bestMove] : [];
  const pvSan = pv.length > 0 ? uciToSan(move.beforeFen, pv) : "—";
  const bestText = move.bestMove
    ? uciToSan(move.beforeFen, [move.bestMove])
    : "—";
  const uncertain = move.uncertain ? T(lang, " · موقت", " · provisional") : "";
  const isTarget = move.color === targetColor;
  const mistake = isTargetMistake(move, targetColor);
  const focus = savedFocus(move);
  return `<div class="analysis-detail${isTarget ? " focus-target" : ""}">
    <div class="detail-head">
      <strong dir="ltr">${westernDigits(move.moveNumber)}${move.color === "w" ? "." : "..."} ${escapeHtml(move.san)}</strong>
      <span class="${qualityClass(move.quality)}">${qualityLabel(move.quality, lang)}${uncertain}</span>
      ${isTarget ? `<span class="focus-badge">${T(lang, "رنگ هدف", "Target color")}</span>` : ""}
    </div>
    <div>${T(lang, "ارزیابی قبل", "Evaluation before")}: <strong dir="ltr">${whiteScoreText(move.beforeWhite)}</strong> · ${T(lang, "بعد", "after")}: <strong dir="ltr">${whiteScoreText(move.afterWhite)}</strong></div>
    <div>${T(lang, "افت برتری بازیکن", "Player edge loss")}: <strong dir="ltr">${westernDigits(move.cpLoss)}</strong> ${T(lang, "سانتیپاون", "centipawns")} · ${T(lang, "عمق", "Depth")} ${westernDigits(move.depth)}</div>
    <div class="focus-line-detail">${T(lang, "دید", "View")} ${colorText(targetColor)}: <strong dir="ltr">${escapeHtml(focus.text)}</strong> · ${escapeHtml(focusAdviceText(focus.verdict))}</div>
    ${mistake ? `<div class="focus-alternative">${T(lang, "حرکت جایگزین Stockfish", "Stockfish alternative")}: <strong dir="ltr">${escapeHtml(bestText)}</strong> · ${T(lang, "ادامه", "Continuation")}: ${escapeHtml(pvSan)}</div>` : ""}
    <div>${T(lang, "بهترین موتور", "Best engine move")}: <strong dir="ltr">${escapeHtml(bestText)}</strong></div>
    <div class="pv-line">${T(lang, "ادامه", "Continuation")}: ${escapeHtml(pvSan)}</div>
    ${lang === "fa" ? `<p>${escapeHtml(move.explanation)}</p>` : ""}
    ${pv.length > 0 ? `<button type="button" data-analysis-pv="${pv.join(" ")}" data-analysis-fen="${move.beforeFen}">${T(lang, "مشاهده ادامه پیشنهادی", "View suggested line")}</button>` : ""}
  </div>`;
}

function renderToolbar(snapshot: GameSnapshot): void {
  // One computation for both button sets. The state is derived from the
  // current session, never from a previous render, so opening a saved game
  // cannot leave a stale "all disabled" state from play mode behind.
  const view = toolbarView({
    cursor: snapshot.cursor,
    moveCount: snapshot.moves.length,
    inPreview: Boolean(boardSession.previewFen),
    // Play mode uses a read-only review clone, so history is browsable.
    locked: false,
    reviewing: Boolean(activeGameId),
    clockWinner: Boolean(clockWinner),
    gameOver: snapshot.isGameOver,
    clockRunning: clock.running,
    paused: clockPausedByUser,
    showArrows,
    analysisActive: activeSideTab === "analysis",
    historyActive: activeSideTab === "history",
    lang,
  });
  render(
    h(Toolbar, {
      view,
      lang,
      actions: {
        newGame: openNewGameDialog,
        first: () => reviewNavigate("first"),
        prev: () => reviewNavigate("prev"),
        next: () => reviewNavigate("next"),
        last: () => reviewNavigate("last"),
        toggleClock: () => {
          if (activeGameId || boardSession.previewFen || clockWinner) return;
          const live = game.snapshot();
          if (live.isGameOver || live.cursor !== live.moves.length) return;
          clockPausedByUser = !clockPausedByUser;
          clock = clockPausedByUser
            ? pauseClock(clock, Date.now())
            : resumeClock(clock, Date.now());
          applyClockWinner();
          renderAll();
        },
        toggleArrows: () => {
          showArrows = !showArrows;
          if (!showArrows) clearUserArrows();
          renderAll();
        },
        openAnalysis: () => selectSideTab("analysis", true),
        openHistory: () => selectSideTab("history", true),
      },
    }),
    toolbarEl,
  );
}

/**
 * Stepping through history is a move action too, so it gets the same sound as
 * playing the move. Backward jumps use the move that was just undone.
 */
function playHistoryMoveSound(
  fromPly: number,
  toPly: number,
  source: ChessGame = game,
): void {
  if (fromPly === toPly) return;
  const index = (toPly > fromPly ? toPly : fromPly) - 1;
  const move = source.getHistory()[index];
  if (move) playMoveSound(move.isCapture);
}

let historySlideTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * A history step should move the piece backward/forward, not materialize it on
 * the new square. The piece is rendered at its destination and then slid in
 * from the square it came from. Capture ghosts are intentionally not replayed
 * on undo: only the moving piece travels.
 */
function animateHistoryMove(
  fromPly: number,
  toPly: number,
  source: ChessGame = game,
): void {
  if (fromPly === toPly) return;
  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  } catch {
    // Harness or WebView without matchMedia: keep the default animation.
  }
  if (typeof boardEl.querySelector !== "function") return;
  const backward = toPly < fromPly;
  const move = source.getHistory()[(backward ? fromPly : toPly) - 1];
  if (!move) return;
  const rect = (square: string) =>
    boardEl.querySelector<HTMLElement>(`[data-square="${square}"]`)?.getBoundingClientRect();
  const fromRect = rect(move.from);
  const toRect = rect(move.to);
  const pieceSquare = backward ? move.from : move.to;
  const piece = boardEl.querySelector<HTMLImageElement>(
    `[data-square="${pieceSquare}"] img`,
  );
  if (!piece || !fromRect || !toRect) return;

  // Backward: start at the destination square. Forward: start at the origin.
  const dx = backward ? toRect.left - fromRect.left : fromRect.left - toRect.left;
  const dy = backward ? toRect.top - fromRect.top : fromRect.top - toRect.top;
  if (dx === 0 && dy === 0) return;

  if (historySlideTimer !== null) clearTimeout(historySlideTimer);
  piece.classList.remove("piece-slide");
  piece.style.setProperty("--slide-x", `${dx}px`);
  piece.style.setProperty("--slide-y", `${dy}px`);
  void piece.offsetWidth; // restart the animation if a key was repeated
  piece.classList.add("piece-slide");
  historySlideTimer = setTimeout(() => {
    historySlideTimer = null;
    piece.classList.remove("piece-slide");
    piece.style.removeProperty("--slide-x");
    piece.style.removeProperty("--slide-y");
  }, 210);
}

/** Review navigation: read-only, works for saved games and normal analysis alike. */
function reviewNavigate(action: "first" | "prev" | "next" | "last"): void {
  if (isPlayView()) {
    const review = playReviewGame ?? enterPlayReview();
    if (!review) return;
    exitPreview();
    clearSelection();
    const before = review.snapshot().cursor;
    if (action === "first") review.goToPly(0);
    else if (action === "prev") review.undo();
    else if (action === "next") review.redo();
    else review.goToPly(review.getHistory().length);
    const after = review.snapshot().cursor;
    playHistoryMoveSound(before, after, review);
    renderPlayAll();
    animateHistoryMove(before, after, review);
    return;
  }
  exitPreview();
  clearSelection();
  const before = game.snapshot().cursor;
  if (action === "first") game.goToPly(0);
  else if (action === "prev") game.undo();
  else if (action === "next") game.redo();
  else game.goToPly(game.getHistory().length);
  const after = game.snapshot().cursor;
  playHistoryMoveSound(before, after);
  renderAll();
  // requestAnalysis repaints the board synchronously; animate after it so the
  // slide starts on the final DOM node.
  void requestAnalysis();
  animateHistoryMove(before, after);
}

function renderSavedList(): void {
  savedCount.textContent = T(
    lang,
    `${westernDigits(savedGames.length)} بازی`,
    `${westernDigits(savedGames.length)} games`,
  );
  if (savedStats) {
    let wins = 0;
    let draws = 0;
    let losses = 0;
    for (const game of savedGames) {
      if (!["1-0", "0-1", "1/2-1/2"].includes(game.result)) continue;
      if (game.result === "1/2-1/2") {
        draws += 1;
      } else {
        const color = game.playerColor === "b" ? "b" : "w";
        if ((game.result === "1-0" && color === "w") || (game.result === "0-1" && color === "b")) {
          wins += 1;
        } else {
          losses += 1;
        }
      }
    }
    savedStats.innerHTML = [
      [T(lang, "بازی", "Games"), savedGames.length],
      [T(lang, "برد", "Wins"), wins],
      [T(lang, "تساوی", "Draws"), draws],
      [T(lang, "باخت", "Losses"), losses],
    ]
      .map(
        ([label, value]) =>
          `<div class="saved-stat"><span>${label}</span><strong>${westernDigits(value)}</strong></div>`,
      )
      .join("");
  }
  if (savedGames.length === 0) {
    savedList.innerHTML = `<div class="saved-empty">${T(lang, "هنوز بازی‌ای ذخیره نشده است.", "No games saved yet.")}</div>`;
    return;
  }

  savedList.innerHTML = savedGames
    .map((item) => {
      const active = item.id === activeGameId;
      return `<article class="saved-item ${active ? "active" : ""}">
        <div class="saved-title strong">${escapeHtml(westernDigits(displayGameName(item.name, item.createdAt)))}</div>
        <div class="saved-subtitle">${escapeHtml(westernDigits(item.white))} <span dir="ltr">–</span> ${escapeHtml(westernDigits(item.black))}</div>
        <div class="saved-result" dir="ltr">${escapeHtml(item.result)}</div>
        <div class="saved-meta">${escapeHtml(formatSavedDate(item.createdAt))} · ${westernDigits(item.moveCount)} ${T(lang, "حرکت", "moves")}</div>
        <div class="saved-buttons">
          <button type="button" data-action="open" data-id="${item.id}">${T(lang, "بازبینی", "Review")}</button>
          <button type="button" data-action="resume" data-id="${item.id}"${["1-0", "0-1", "1/2-1/2"].includes(item.result) ? ` disabled title="${T(lang, "بازی تمامشده قابل ادامه نیست", "A finished game cannot be resumed")}"` : ""}>${T(lang, "ادامه بازی", "Resume")}</button>
          <button type="button" data-action="rename" data-id="${item.id}">${T(lang, "تغییر نام", "Rename")}</button>
          <button type="button" data-action="export" data-id="${item.id}">PGN</button>
          <button type="button" class="danger" data-action="delete" data-id="${item.id}">${T(lang, "حذف", "Delete")}</button>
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
  targetFocusBadge.textContent = `${T(lang, "رنگ هدف", "Target color")}: ${colorText(targetColor)}`;
  targetFocusBadge.title = T(
    lang,
    "تحلیل و اشتباهات از دید این رنگ",
    "Analysis and mistakes from this color's view",
  );
  targetFocusBadge.dataset.target = targetColor;
}

function renderAll(): void {
  if (isPlayView()) {
    renderPlayAll();
    return;
  }
  boardColumn.classList.remove("play-view");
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
  previewBar.hidden = !boardSession.previewFen;
  if (boardSession.previewFen) previewText.textContent = boardSession.previewTitle;
  reviewBar.hidden = !activeGameId;
  if (activeGameId) reviewInfo.textContent = reviewText(snapshot);
  btnReviewNew.textContent = T(lang, "بازگشت به بازی", "Back to game");
  if (playActions) playActions.hidden = true;
  settingPlayEnabled.checked = playEnabled;
  scheduleSessionSave();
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
      engineBadge.textContent = T(
        lang,
        `Stockfish متصل — ${status.engine.path.split("/").pop()}`,
        `Stockfish connected — ${status.engine.path.split("/").pop()}`,
      );
      engineBadge.className = "engine-badge ok";
    } else {
      engineBadge.textContent =
        (status.error && localizeMessage(status.error)) ||
        T(lang, "Stockfish در دسترس نیست", "Stockfish unavailable");
      engineBadge.className = "engine-badge error";
    }
  } catch (error) {
    engineBadge.textContent = `${T(lang, "خطای سرور محلی", "Local server error")}: ${localizeMessage(
      error instanceof Error ? error.message : String(error),
    )}`;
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
  applySideTab("analysis");
  renderAll();
  void requestAnalysis();
}

function startNewGame(config: ClockConfig = preferredClockConfig): void {
  game.newGame();
  clearUserArrows();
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
  applySideTab("analysis");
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
    applySideTab("history");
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
  applySideTab("analysis");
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
  confirmText.textContent = T(
    lang,
    `بازی «${item.white} – ${item.black}» حذف شود؟ این عمل قابل بازگشت نیست.`,
    `Delete the game “${item.white} – ${item.black}”? This cannot be undone.`,
  );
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

function setPlayArrows(moves: string[]): void {
  playArrows = moves;
  playArrowFen = moves.length > 0 ? playGame?.getFen() ?? null : null;
}

function renderPlayArrows(): BoardArrow[] {
  if (
    !shouldShowPlayArrows({
      playEnabled,
      showArrows,
      turn: playGame?.snapshot().turn ?? "w",
      humanColor: playHumanColor,
      mode: playMode,
      autoApply: playAutoApply,
      hasArrows: playArrows.length > 0,
      hint: playHintMode,
    })
  ) {
    return [];
  }
  // A suggestion belongs to the position it was searched for. If the board has
  // moved on (engine reply, takeback, premove), never draw it on the new one.
  const fen = playGame?.getFen() ?? null;
  if (!fen || playArrowFen !== fen) return [];
  // Only legal moves of that exact position may become arrows, so the tail
  // always starts on a square holding the piece that moves.
  let legal: Set<string> | null = null;
  try {
    legal = new Set(
      new Chess(fen)
        .moves({ verbose: true })
        .map((move) => `${move.from}${move.to}${move.promotion ?? ""}`),
    );
  } catch {
    legal = null;
  }
  const colors = ["#4ade80", "#facc15", "#60a5fa"];
  const moves = playArrows.slice(0, 3);
  // Only arrows sharing a square and a line are pushed aside; everything
  // else starts exactly on its piece's centre.
  const offsets = spreadArrowOffsets(moves, playerColor);
  return moves
    .map((uci, i) => {
      if (!legal?.has(uci)) return null;
      return boardArrow(
        uci.slice(0, 2),
        uci.slice(2, 4),
        colors[i]!,
        `play-arrow-${i}`,
        offsets[i] ?? 0,
      );
    })
    .filter((arrow): arrow is BoardArrow => arrow !== null);
}

function playStatusText(): string {
  if (!playGame) return "";
  if (premove) {
    return T(
      lang,
      `پیش‌حرکت ${premoveSan()} — در انتظار حریف`,
      `Premove ${premoveSan()} — waiting for the opponent`,
    );
  }
  const turn = playGame.snapshot().turn;
  const level = playLevelForTurn();
  const label =
    level === "max"
      ? T(lang, "حداکثر قدرت Stockfish", "Maximum Stockfish strength")
      : T(
          lang,
          `سطح هدف تقریبی ${westernDigits(level)}`,
          `Approximate target level ${westernDigits(level)}`,
        );
  if (playBusy) {
    if (playHintMode) {
      return T(
        lang,
        `در حال محاسبهٔ راهنما — ${colorText(turn)}`,
        `Computing a hint — ${colorText(turn)}`,
      );
    }
    return T(
      lang,
      `در حال جستجو — ${colorText(turn)} · ${label}`,
      `Searching — ${colorText(turn)} · ${label}`,
    );
  }
  return `${colorText(turn)} · ${label}${playMessage ? ` — ${localizeMessage(playMessage)}` : ""}`;
}

function stopPlayForOutcome(): void {
  playSeq++;
  stopPlayPolling();
  playBusy = false;
  playAutoApply = false;
  playHintMode = false;
  premove = null;
  playArrows = [];
  void api.playStop().catch(() => undefined);
  clockPausedByUser = true;
  clock = pauseClock(clock, Date.now());
}

function resignPlay(): void {
  if (!playGame || playOutcome || clockWinner) return;
  const snapshot = playGame.snapshot();
  if (snapshot.isGameOver) return;
  const loser = playMode === "ai" ? playHumanColor : snapshot.turn;
  const winner = loser === "w" ? "b" : "w";
  playOutcome = "resign";
  playResignedBy = loser;
  saveResult.value = winner === "w" ? "1-0" : "0-1";
  stopPlayForOutcome();
  renderPlayAll();
}

function drawPlay(): void {
  if (!playGame || playOutcome || clockWinner) return;
  if (playGame.snapshot().isGameOver) return;
  playOutcome = "draw";
  playResignedBy = null;
  saveResult.value = "1/2-1/2";
  stopPlayForOutcome();
  renderPlayAll();
}

function rematchPlay(): void {
  if (!playGame) return;
  saveResult.value = "*";
  activatePlayGame(
    new ChessGame(),
    null,
    playMode === "ai" ? playHumanColor : playerColor,
  );
}

function sanForUci(uci: string): string {
  if (!playGame) return uci;
  try {
    const probe = new Chess(playGame.getFen());
    return probe.move(uciToDescriptor(uci)).san;
  } catch {
    return uci;
  }
}

/** Ask the shared engine for the strongest move; nothing is applied. */
function requestHint(): void {
  if (!playCanHint()) return;
  clearUserArrows();
  void startPlaySearch(false, true);
}

/** Discard the last human move (and the engine's reply in PvE). */
function takebackPlay(): void {
  const plies = takebackPlies();
  if (!playGame || plies === 0 || playHasFinished()) return;
  // Discard any search for the position that is being taken back.
  playSeq++;
  stopPlayPolling();
  playBusy = false;
  playAutoApply = false;
  playHintMode = false;
  premove = null;
  playArrows = [];
  playMessage = "";
  void api.playStop().catch(() => undefined);

  const result = playGame.takeBack(plies);
  if (!result.ok) {
    renderPlayAll();
    return;
  }
  clearUserArrows();
  clearSelection();
  exitPreview();
  // Time already spent is not refunded; only the running side is realigned.
  clock = alignClockSide(clock, result.snapshot.turn, Date.now());
  renderPlayAll();
  void startPlaySearch(false);
}

function enterPlayReview(): ChessGame | null {
  if (!playGame) return null;
  const clone = new ChessGame();
  try {
    clone.importPgn(playGame.exportFullPgn());
  } catch {
    return null;
  }
  clone.goToPly(playGame.snapshot().cursor);
  playReviewGame = clone;
  playSeq++;
  stopPlayPolling();
  playBusy = false;
  playAutoApply = false;
  playHintMode = false;
  premove = null;
  playArrows = [];
  playMessage = "";
  void api.playStop().catch(() => undefined);
  return clone;
}

function exitPlayReview(): void {
  if (!playReviewGame) return;
  playReviewGame = null;
  clearSelection();
  exitPreview();
  renderPlayAll();
  const live = playGame?.snapshot();
  if (live && !live.isGameOver && !clockWinner && !playOutcome) {
    void startPlaySearch(
      playMode === "ai" && live.turn !== playHumanColor,
    );
  }
}

function renderPlayAll(): void {
  // A stale play callback must never repaint the board, orientation or
  // navigation controls after the UI has switched to Review/analysis.
  if (!isPlayView()) return;
  boardColumn.classList.add("play-view");
  const liveSnapshot = playGame.snapshot();
  const displayGame = playReviewGame ?? playGame;
  const snapshot = displayGame.snapshot();
  // Clocks and player identity stay live; only the board/history are reviewed.
  syncClockActivity(liveSnapshot);
  renderPlayers(liveSnapshot);
  renderStatus(liveSnapshot);
  renderBoard(snapshot, playReviewGame ? [] : renderPlayArrows());
  renderMoveList(snapshot);
  renderToolbar(snapshot);
  applyBoardOrientation();
  renderTargetFocus();
  settingPlayEnabled.checked = true;
  updatePlayModeUi();
  settingPlayHumanColor.value = playHumanColor;
  settingPlayPlayerLevel.value = String(playPlayerLevel);
  settingPlayOpponentLevel.value = String(playOpponentLevel);
  const resignedWinner =
    playResignedBy === "w" ? "b" : playResignedBy === "b" ? "w" : null;
  playStatusEl.textContent =
    playOutcome === "draw"
      ? T(lang, "تساوی توافقی", "Draw agreed")
      : playOutcome === "resign" && playResignedBy && resignedWinner
        ? T(
            lang,
            `${colorText(playResignedBy)} تسلیم شد — ${colorText(resignedWinner)} برنده`,
            `${colorText(playResignedBy)} resigned — ${colorText(resignedWinner)} wins`,
          )
        : playReviewGame
          ? T(lang, "مرور تاریخچه — بازی زنده موقتاً متوقف است", "Reviewing history — live game paused")
          : playStatusText();
  if (playActions) {
    playActions.hidden = false;
    const finished =
      Boolean(playOutcome) ||
      Boolean(playReviewGame) ||
      Boolean(clockWinner) ||
      liveSnapshot.isGameOver;
    if (btnPlayDraw) btnPlayDraw.disabled = finished;
    if (btnPlayResign) btnPlayResign.disabled = finished;
    if (btnPlayRematch) btnPlayRematch.disabled = false;
    if (btnPlayHint) btnPlayHint.disabled = finished || !playCanHint();
    if (btnPlayTakeback) {
      btnPlayTakeback.disabled = finished || takebackPlies() === 0;
    }
  }
  btnPlayStop.disabled = !playBusy;
  previewBar.hidden = true;
  reviewBar.hidden = !playReviewGame;
  if (playReviewGame) {
    reviewInfo.textContent = T(
      lang,
      `مرور حرکت ${westernDigits(snapshot.cursor)} از ${westernDigits(snapshot.moves.length)}`,
      `Reviewing move ${snapshot.cursor} of ${snapshot.moves.length}`,
    );
    btnReviewNew.textContent = T(lang, "بازگشت به بازی زنده", "Return to live");
  } else {
    btnReviewNew.textContent = T(lang, "بازگشت به بازی", "Back to game");
  }
  scheduleSessionSave();
}

function stopPlayPolling(): void {
  if (playTimer !== null) {
    window.clearInterval(playTimer);
    playTimer = null;
  }
  playPolling = false;
}

async function startPlaySearch(autoApply: boolean, hint = false): Promise<void> {
  if (!playEnabled || !playGame || playReviewGame || playOutcome) return;
  const seq = ++playSeq;
  playBusy = true;
  playAutoApply = autoApply && !hint;
  playHintMode = hint;
  playArrows = [];
  playMessage = "";
  renderPlayAll();
  try {
    const snapshot = playGame.snapshot();
    const view = clockView(clock, Date.now());
    const remaining = snapshot.turn === "w" ? view.whiteMs : view.blackMs;
    // Spend less time when the clock is short; cap long searches on a phone.
    const safetyMs = Math.max(500, Math.min(10_000, Math.round(remaining / 25)));
    const response = await api.playStart({
      fen: snapshot.startFen,
      moves: playGame.getHistory().map((move) => move.uci),
      level: hint ? "max" : playLevelForTurn(),
      safetyMs,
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
      // A complete candidate batch arrives long before the search settles.
      // Draw its leading moves now so suggestion arrows update live instead
      // of appearing only after the final move is chosen.
      if (progress.result?.arrows?.length) {
        setPlayArrows(progress.result.arrows);
      }
      playMessage = `iteration ${westernDigits(progress.processed)}`;
      renderPlayAll();
      return;
    }
    if (!progress.done) return;
    stopPlayPolling();
    playBusy = false;
    const result = progress.result;
    let premoveRan = false;
    if (!result || result.error) {
      playMessage = result?.error ?? progress.error ?? "جستجو نتیجهای نداد.";
      playArrows = [];
    } else if (playHintMode) {
      // A hint is a request, never a move: show the best line and name it.
      setPlayArrows(result.arrows);
      const best = result.chosen ?? result.arrows[0] ?? null;
      playMessage = best
        ? T(
            lang,
            `راهنما: ${sanForUci(best)} (حداکثر قدرت)`,
            `Hint: ${sanForUci(best)} (full strength)`,
          )
        : T(lang, "راهنمایی یافت نشد.", "No hint was found.");
    } else {
      // Never display the opponent's analysis arrows. Suggestions are only
      // shown for the human player's own turn.
      setPlayArrows(
        !playAutoApply &&
          (playMode === "pvp" || playGame?.snapshot().turn === playHumanColor)
          ? result.arrows
          : [],
      );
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
          animateCapture(applied.move);
          playMoveSound(applied.move.isCapture);
          applyPlayClockForMove(mover);
          // The arrows belonged to the position before the engine moved.
          playArrows = [];
          clearSelection();
          premoveRan = applyQueuedPremove();
        } else {
          playMessage = "حرکت انتخابشده قانونی نبود و اجرا نشد.";
        }
      }
    }
    renderPlayAll();
    if (premoveRan) {
      // The human's premove is on the board: the engine has to answer it.
      if (playGame && !playGame.snapshot().isGameOver && !clockWinner) {
        void startPlaySearch(true);
      }
    } else if (!result?.error && playAutoApply && playGame && !playGame.snapshot().isGameOver) {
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

/**
 * A captured piece bursts where it stood. Called while the old board is still
 * rendered (before renderAll), so the real image can be cloned for the effect.
 * En passant captures land beside the moving pawn, not on its destination.
 */
function animateCapture(move: MoveRecord): void {
  if (!move.isCapture || !move.captured) return;
  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  } catch {
    // Harness or WebView without matchMedia: show the default animation.
  }
  const square = move.isEnPassant
    ? `${move.to[0]}${move.from[1]}`
    : move.to;
  const source = boardEl.querySelector<HTMLElement>(`[data-square="${square}"]`);
  const image = source?.querySelector<HTMLImageElement>("img");
  if (!source || !image) return;
  const rect = source.getBoundingClientRect();
  if (rect.width === 0) return;

  const burst = document.createElement("div");
  burst.className = "board-capture-ghost";
  burst.setAttribute("aria-hidden", "true");
  burst.style.left = `${rect.left + rect.width / 2}px`;
  burst.style.top = `${rect.top + rect.height / 2}px`;
  burst.style.width = `${rect.width * 0.88}px`;
  burst.style.height = `${rect.height * 0.88}px`;
  const piece = image.cloneNode() as HTMLImageElement;
  piece.alt = "";
  burst.append(piece);
  for (let i = 0; i < 4; i += 1) {
    const spark = document.createElement("span");
    spark.className = "capture-spark";
    burst.append(spark);
  }
  document.body.append(burst);
  window.setTimeout(() => burst.remove(), 560);
}

function playCommitMove(uci: string): void {
  if (!playGame || playReviewGame || playOutcome || clockWinner) return;
  premove = null;
  const mover = playGame.snapshot().turn;
  const result = playGame.playMove(uci);
  clearSelection();
  exitPreview();
  if (result.ok) {
    animateCapture(result.move);
    playMoveSound(result.move.isCapture);
    applyPlayClockForMove(mover);
    // Discard an in-flight suggestion search for the previous position.
    playSeq++;
    stopPlayPolling();
    playBusy = false;
    playHintMode = false;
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
  playReviewGame = null;
  playOutcome = null;
  playResignedBy = null;
  clearUserArrows();
  playGameId = gameId;
  playHintMode = false;
  premove = null;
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
  applySideTab("history");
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
  playReviewGame = null;
  playOutcome = null;
  playResignedBy = null;
  playResumeClock = null;
  playResumeMoveCount = 0;
  playHintMode = false;
  premove = null;
  playArrows = [];
  playMessage = "";
  clockPausedByUser = clockPausedBeforePlay;
  persistPlayEnabled(false);
  clearSelection();
  applySideTab("analysis");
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
  if (result.ok) animateCapture(result.move);
  // chess.js is the only legality authority; an illegal move must not touch clocks.
  if (result.ok && !boardSession.previewFen && !activeGameId && !clockWinner) {
    playMoveSound(result.move.isCapture);
    clock = applyMoveClock(clock, mover, Date.now());
    applyClockWinner();
  }
  clearSelection();
  exitPreview();
  renderAll();
  if (result.ok) void requestAnalysis();
}

function handleSquareClick(square: string): void {
  if (boardSession.previewFen || clockWinner) return;
  if (activeGameId && !playEnabled) {
    showSavedMessage("در حالت بازبینی نمیتوان حرکت جدید زد. ابتدا به بازی جدید بازگردید.");
    return;
  }
  if (playEnabled) {
    if (!playGame) return;
    if (playOutcome) return;
    if (playReviewGame) {
      playMessage = T(lang, "ابتدا به بازی زنده بازگردید", "Return to the live game first");
      renderPlayAll();
      return;
    }
    // Waiting for the engine: clicks prepare a premove instead of moving.
    if (premoveAllowed()) {
      handlePremoveClick(square);
      return;
    }
    // In PvP both colours are played by the human; in PvE only one.
    if (playMode === "ai" && playGame.snapshot().turn !== playHumanColor) return;
    // A suggestion-only search (autoApply=false) must not block the human.
    if (playBusy && playAutoApply) return;
  }
  const activeGame = playEnabled && playGame ? playGame : game;
  const snapshot = activeGame.snapshot();
  if (snapshot.isGameOver) return;

  const selected = boardSession.selected;
  if (selected) {
    const exact = boardSession.targets.find((move) => move.slice(0, 4) === `${selected}${square}`);
    if (exact) {
      const promotions = boardSession.targets.filter(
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

  const piece = pieceAt(activeGame.getBoard(), square);
  if (piece && piece.color === snapshot.turn) {
    boardSession.select(square, activeGame.getLegalMoves(square));
  } else {
    clearSelection();
  }
  renderAll();
}

function showPreview(title: string, pv: string[], baseFen?: string): void {
  if (pv.length === 0) return;
  try {
    const temp = new Chess(baseFen ?? game.getFen());
    for (const uci of pv) temp.move(uciToDescriptor(uci) as never);
    const fen = temp.fen();
    boardSession.showPreview({ fen, pv, title });
    renderAll();
    // The analysis panel must describe the position being previewed.
    void requestAnalysis({
      positionCommand: `position fen ${fen}`,
      fen,
    });
  } catch {
    boardSession.exitPreview();
    renderAll();
    void requestAnalysis();
  }
}

type BoardDrag = {
  pointerId: number;
  from: string;
  startX: number;
  startY: number;
  lastX: number;
  /** Keeps the drag image above a finger so the touch does not hide it. */
  offsetY: number;
  /** Dragged squares are premove targets; drop queues instead of moving. */
  premove: boolean;
  moves: string[];
  ghost: HTMLImageElement | null;
  moved: boolean;
  tiltTimer: ReturnType<typeof setTimeout> | null;
};

let boardDrag: BoardDrag | null = null;
let arrowDrag: {
  pointerId: number;
  from: string;
  startX: number;
  startY: number;
} | null = null;
let suppressBoardClick = false;
let suppressBoardClickTimer: ReturnType<typeof setTimeout> | null = null;

type DragContext = { game: ChessGame; premove: boolean };

function dragContext(): DragContext | null {
  if (boardSession.previewFen || clockWinner || (activeGameId && !playEnabled)) return null;
  if (playEnabled) {
    if (!playGame || playReviewGame || playOutcome) return null;
    if (playMode === "ai" && playGame.snapshot().turn !== playHumanColor) {
      // Waiting for the engine: dragging also prepares a premove.
      return premoveAllowed() ? { game: playGame, premove: true } : null;
    }
    if (playBusy && playAutoApply) return null;
    return { game: playGame, premove: false };
  }
  return { game, premove: false };
}

function clearBoardDrag(keepGhost = false): void {
  if (boardDrag?.tiltTimer) clearTimeout(boardDrag.tiltTimer);
  if (boardDrag?.ghost && !keepGhost) boardDrag.ghost.remove();
  boardEl.querySelectorAll(".drag-origin, .drag-legal").forEach((square) => {
    square.classList.remove("drag-origin", "drag-legal");
  });
  boardDrag = null;
}

/** Land the released piece on its square (or back home) with a crisp snap. */
function settleDragGhost(
  ghost: HTMLImageElement | null,
  target: HTMLElement | null,
  landedSquare?: string,
): void {
  if (!ghost) return;
  if (target) {
    const rect = target.getBoundingClientRect();
    ghost.style.left = `${rect.left + rect.width / 2}px`;
    ghost.style.top = `${rect.top + rect.height / 2}px`;
  }
  // The move has already rendered on the board; keep that copy hidden until the
  // released piece arrives, so the drop reads as one piece clicking into place
  // instead of two overlapping copies or a fading ghost.
  const landing = landedSquare
    ? boardEl.querySelector<HTMLElement>(`[data-square="${landedSquare}"]`)
    : null;
  landing?.classList.add("drag-landing");
  ghost.classList.add("drag-settle");
  ghost.style.transform = "translate(-50%, -50%) scale(1) rotate(0deg)";
  window.setTimeout(() => {
    ghost.remove();
    landing?.classList.remove("drag-landing");
  }, 140);
}

function boardSquareAt(x: number, y: number): HTMLElement | null {
  return document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-square]") ?? null;
}

function onBoardPointerDown(event: PointerEvent): void {
  if (event.button === 2) {
    const square = (event.target as HTMLElement).closest<HTMLElement>("[data-square]");
    const from = square?.dataset.square;
    if (!square || !from) return;
    event.preventDefault();
    arrowDrag = {
      pointerId: event.pointerId,
      from,
      startX: event.clientX,
      startY: event.clientY,
    };
    return;
  }
  if (event.button !== 0 || boardDrag) return;
  const square = (event.target as HTMLElement).closest<HTMLElement>("[data-square]");
  const from = square?.dataset.square;
  if (!square || !from) return;
  const context = dragContext();
  if (!context) return;
  const piece = pieceAt(context.game.getBoard(), from);
  const moverColor = context.premove
    ? playHumanColor
    : context.game.snapshot().turn;
  if (!piece || piece.color !== moverColor) return;

  const moves = context.premove
    ? premoveMoves(context.game.getFen(), playHumanColor, from)
    : context.game.getLegalMoves(from);
  if (moves.length === 0) return;
  boardDrag = {
    pointerId: event.pointerId,
    from,
    startX: event.clientX,
    startY: event.clientY,
    lastX: event.clientX,
    offsetY: event.pointerType === "mouse" ? 0 : -18,
    premove: context.premove,
    moves,
    ghost: null,
    moved: false,
    tiltTimer: null,
  };
}

function onBoardPointerMove(event: PointerEvent): void {
  const drag = boardDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;

  if (!drag.moved) {
    drag.moved = true;
    const origin = boardEl.querySelector<HTMLElement>(`[data-square="${drag.from}"]`);
    const pieceImage = origin?.querySelector<HTMLImageElement>("img");
    if (!origin || !pieceImage) {
      clearBoardDrag();
      return;
    }
    origin.classList.add("drag-origin");
    for (const move of drag.moves) {
      boardEl.querySelector(`[data-square="${move.slice(2, 4)}"]`)?.classList.add("drag-legal");
    }
    drag.ghost = pieceImage.cloneNode() as HTMLImageElement;
    drag.ghost.className = "board-drag-ghost";
    drag.ghost.setAttribute("aria-hidden", "true");
    drag.ghost.style.width = `${origin.getBoundingClientRect().width * 0.88}px`;
    drag.ghost.style.height = `${origin.getBoundingClientRect().height * 0.88}px`;
    drag.ghost.style.transform = "translate(-50%, -50%) scale(1.02)";
    document.body.append(drag.ghost);
  }

  event.preventDefault();
  if (drag.ghost) {
    // Lean the piece into the direction it is being dragged; when the pointer
    // stops, the tilt eases back to upright on its own.
    const dx = event.clientX - drag.lastX;
    drag.lastX = event.clientX;
    const tilt = Math.max(-16, Math.min(16, dx * 1.7));
    const scale = 1.12 + Math.min(Math.abs(dx) * 0.004, 0.05);
    // Keep the dragged piece inside the board even when the pointer leaves it.
    const boardRect = boardEl.getBoundingClientRect();
    const pieceW = parseFloat(drag.ghost.style.width) || 0;
    const pieceH = parseFloat(drag.ghost.style.height) || 0;
    // Include the 1.12 scale and the ±16° tilt in the collision margin.
    const marginW = (pieceW / 2) * 1.45;
    const marginH = (pieceH / 2) * 1.45;
    const x = Math.max(
      boardRect.left + marginW,
      Math.min(boardRect.right - marginW, event.clientX),
    );
    const y = Math.max(
      boardRect.top + marginH,
      Math.min(boardRect.bottom - marginH, event.clientY + drag.offsetY),
    );
    drag.ghost.style.left = `${x}px`;
    drag.ghost.style.top = `${y}px`;
    drag.ghost.style.transform =
      `translate(-50%, -50%) scale(${scale.toFixed(2)}) rotate(${tilt.toFixed(1)}deg)`;
    if (drag.tiltTimer) clearTimeout(drag.tiltTimer);
    drag.tiltTimer = setTimeout(() => {
      if (drag.ghost) {
        drag.ghost.style.transform = "translate(-50%, -50%) scale(1.12) rotate(0deg)";
      }
    }, 110);
  }
}

function finishBoardPointer(event: PointerEvent, cancelled = false): void {
  const drag = boardDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const moved = drag.moved;
  const from = drag.from;
  const isPremove = drag.premove;
  const destination = moved ? boardSquareAt(event.clientX, event.clientY)?.dataset.square : undefined;
  const legalMove = destination
    ? drag.moves.find((move) => move.slice(2, 4) === destination)
    : undefined;
  const ghost = drag.ghost;
  const fromSquare = boardEl.querySelector<HTMLElement>(`[data-square="${from}"]`);
  const toSquare = destination
    ? boardEl.querySelector<HTMLElement>(`[data-square="${destination}"]`)
    : null;

  clearBoardDrag(true);
  if (!moved) {
    ghost?.remove();
    return;
  }

  event.preventDefault();
  suppressBoardClick = true;
  if (suppressBoardClickTimer) clearTimeout(suppressBoardClickTimer);
  suppressBoardClickTimer = setTimeout(() => {
    suppressBoardClick = false;
    suppressBoardClickTimer = null;
  }, 350);

  if (cancelled) {
    settleDragGhost(ghost, fromSquare);
    return;
  }
  if (!legalMove || !destination) {
    settleDragGhost(ghost, fromSquare);
    dismissUserArrows();
    handleSquareClick(from);
    return;
  }

  // A premove skips the promotion dialog: it queue as a queen and is checked
  // against the real position after the engine replies.
  if (isPremove) {
    if (queuePremove(from, destination)) {
      renderPlayAll();
      settleDragGhost(
        ghost,
        boardEl.querySelector<HTMLElement>(`[data-square="${destination}"]`),
        destination,
      );
    } else {
      settleDragGhost(ghost, fromSquare);
    }
    return;
  }

  const promotionMoves = drag.moves.filter(
    (move) => move.slice(2, 4) === destination && move.length === 5,
  );
  if (promotionMoves.length > 0) {
    settleDragGhost(ghost, toSquare);
    dismissUserArrows();
    promotionTarget = { from, to: destination };
    promotionModal.hidden = false;
    return;
  }
  commitMove(legalMove.slice(0, 4));
  settleDragGhost(ghost, toSquare, destination);
}

// Never let the browser start its own image drag or text selection on a piece.
boardEl.addEventListener("dragstart", (event) => event.preventDefault());
boardEl.addEventListener("dblclick", (event) => event.preventDefault());

// Right-drag draws a temporary annotation arrow from source to destination.
boardEl.addEventListener("contextmenu", (event) => event.preventDefault());
window.addEventListener("pointerup", (event) => {
  const drag = arrowDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  arrowDrag = null;
  // A plain right-click (no right-drag) cancels a queued premove.
  const clickOnly =
    Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6;
  if (clickOnly && cancelPremove()) {
    renderPlayAll();
    return;
  }
  const target = boardSquareAt(event.clientX, event.clientY)?.dataset.square;
  const active = isPlayView() ? playReviewGame ?? playGame : game;
  if (!target || !active) return;
  if (!showArrows) showArrows = true;
  const fen = active.getFen();
  if (target === drag.from) {
    clearUserArrows();
    userArrowFen = fen;
  } else {
    const index = userArrows.findIndex(
      (arrow) => arrow.from === drag.from && arrow.to === target,
    );
    if (index >= 0) userArrows.splice(index, 1);
    else userArrows.push({ from: drag.from, to: target });
    userArrowFen = fen;
  }
  renderAll();
});
window.addEventListener("pointercancel", () => {
  arrowDrag = null;
});

boardEl.addEventListener("click", (event) => {
  if (event.detail > 1) return;
  if (suppressBoardClick) {
    suppressBoardClick = false;
    if (suppressBoardClickTimer) clearTimeout(suppressBoardClickTimer);
    suppressBoardClickTimer = null;
    return;
  }
  const squareEl = (event.target as HTMLElement).closest<HTMLElement>("[data-square]");
  if (squareEl?.dataset.square) {
    dismissUserArrows();
    handleSquareClick(squareEl.dataset.square);
  }
});
/** Arrow keys step through the move history; a modal or text field keeps them. */
function onMoveNavigationKey(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const target = event.target as Element | null;
  if (
    target &&
    typeof target.closest === "function" &&
    target.closest("input, textarea, select, [contenteditable='true']")
  ) {
    return;
  }
  if (document.querySelector(".modal:not([hidden])")) return;
  const source = isPlayView() ? playReviewGame ?? playGame : game;
  if (!source) return;
  const action = moveKeyAction(event.key);
  if (!action) return;

  const snapshot = source.snapshot();
  const nav = navigationDisabled({
    cursor: snapshot.cursor,
    moveCount: snapshot.moves.length,
    inPreview: Boolean(boardSession.previewFen),
  });
  if ((action === "prev" && nav.prev) || (action === "next" && nav.next)) return;

  event.preventDefault();
  reviewNavigate(action);
}

document.addEventListener("keydown", onMoveNavigationKey);
boardEl.addEventListener("pointerdown", onBoardPointerDown);
window.addEventListener("pointermove", onBoardPointerMove, { passive: false });
window.addEventListener("pointerup", (event) => finishBoardPointer(event));
window.addEventListener("pointercancel", (event) => finishBoardPointer(event, true));

moveListEl.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-ply]");
  if (!button) return;
  const ply = Number(button.dataset.ply);
  if (isPlayView()) {
    const review = playReviewGame ?? enterPlayReview();
    if (!review) return;
    const before = review.snapshot().cursor;
    exitPreview();
    clearSelection();
    review.goToPly(ply);
    const after = review.snapshot().cursor;
    playHistoryMoveSound(before, after, review);
    renderPlayAll();
    animateHistoryMove(before, after, review);
    return;
  }
  const before = game.snapshot().cursor;
  exitPreview();
  clearSelection();
  game.goToPly(ply);
  const after = game.snapshot().cursor;
  playHistoryMoveSound(before, after);
  renderAll();
  void requestAnalysis();
  animateHistoryMove(before, after);
});

analysisBody.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-pv]");
  if (!button?.dataset.pv) return;
  const pv = button.dataset.pv.split(" ").filter(Boolean);
  showPreview(button.querySelector(".pv")?.textContent ?? "خط پیشنهادی", pv);
});

gameAnalysisGraph?.addEventListener("click", (event) => {
  const target = (event.target as Element).closest("[data-graph-ply]");
  if (!target) return;
  const ply = Number(target.getAttribute("data-graph-ply"));
  if (!Number.isInteger(ply)) return;
  const before = game.snapshot().cursor;
  exitPreview();
  clearSelection();
  game.goToPly(ply);
  const after = game.snapshot().cursor;
  playHistoryMoveSound(before, after);
  renderAll();
  void requestAnalysis();
  animateHistoryMove(before, after);
});

gameAnalysisMoves.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-analysis-ply]");
  if (!button) return;
  const ply = Number(button.dataset.analysisPly);
  const before = game.snapshot().cursor;
  exitPreview();
  clearSelection();
  game.goToPly(ply);
  const after = game.snapshot().cursor;
  playHistoryMoveSound(before, after);
  renderAll();
  // Keep the live MultiPV panel in sync with the newly displayed position.
  void requestAnalysis();
  animateHistoryMove(before, after);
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

btnReviewNew.addEventListener("click", () => {
  if (isPlayView() && playReviewGame) {
    exitPlayReview();
    return;
  }
  leaveReview();
});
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
      else selectSideTab("analysis");
    } else if (item === "play") {
      if (activeGameId) leaveReview();
      if (!playEnabled) void enterPlayMode();
    } else if (item === "settings") {
      selectSideTab("settings", true);
    }
    setMenuOpen(false);
  });
});

document.addEventListener("click", (event) => {
  if (!appMenu.classList.contains("open")) return;
  if (!(event.target as HTMLElement).closest(".topbar")) setMenuOpen(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setMenuOpen(false);
    if (cancelPremove()) {
      renderPlayAll();
      return;
    }
    if (playReviewGame) {
      exitPlayReview();
      return;
    }
    if (
      layoutMode === "theater" &&
      !document.querySelector(".modal:not([hidden])")
    ) {
      applyLayoutMode(layoutBeforeTheater);
    }
    return;
  }
  if (event.key.toLowerCase() !== "f") return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const target = event.target as Element | null;
  if (
    target &&
    typeof target.closest === "function" &&
    target.closest("input, textarea, select, [contenteditable='true']")
  ) {
    return;
  }
  if (document.querySelector(".modal:not([hidden])")) return;
  event.preventDefault();
  applyLayoutMode(layoutMode === "theater" ? layoutBeforeTheater : "theater");
});

langSwitch.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-lang]");
  if (!button) return;
  const next = button.dataset.lang;
  if ((next === "fa" || next === "en") && next !== lang) applyLanguage(next);
});

sideNavEl.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-side-nav]");
  if (!button) return;
  const tab = button.dataset.sideNav as SideTab | undefined;
  if (tab) selectSideTab(tab, true);
});

btnTopSettings.addEventListener("click", () => {
  setMenuOpen(false);
  selectSideTab("settings", true);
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
  premove = null;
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
  premove = null;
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
settingPlayPremoves.addEventListener("change", () => {
  playPremovesEnabled = settingPlayPremoves.checked;
  persistFlag(PREMOVES_KEY, playPremovesEnabled);
  if (!playPremovesEnabled) premove = null;
  if (playEnabled && playGame) renderPlayAll();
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
btnPlayDraw?.addEventListener("click", drawPlay);
btnPlayResign?.addEventListener("click", resignPlay);
btnPlayRematch?.addEventListener("click", rematchPlay);
btnPlayHint?.addEventListener("click", requestHint);
btnPlayTakeback?.addEventListener("click", takebackPlay);
settingCoordinates?.addEventListener("change", () => {
  showCoordinates = Boolean(settingCoordinates.checked);
  persistFlag(COORDINATES_KEY, showCoordinates);
  applyBoardDisplay();
});
settingLastMove?.addEventListener("change", () => {
  highlightLastMove = Boolean(settingLastMove.checked);
  persistFlag(LAST_MOVE_KEY, highlightLastMove);
  applyBoardDisplay();
});
settingPieceAnimations?.addEventListener("change", () => {
  pieceAnimations = Boolean(settingPieceAnimations.checked);
  persistFlag(ANIMATIONS_KEY, pieceAnimations);
  applyBoardDisplay();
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
const changeLayout = (value: string): void => {
  if (LAYOUT_MODES.includes(value as LayoutMode)) {
    applyLayoutMode(value as LayoutMode);
  }
};
settingLayoutMode?.addEventListener("change", () => {
  changeLayout(settingLayoutMode.value);
  // A focused <select> owns arrow keys; release it so board navigation works.
  settingLayoutMode.blur();
});
settingTheme?.addEventListener("change", () => {
  const value = settingTheme.value;
  applyTheme(THEME_MODES.includes(value as ThemeMode) ? (value as ThemeMode) : "system");
  settingTheme.blur();
});
layoutSelect?.addEventListener("change", () => {
  changeLayout(layoutSelect.value);
  layoutSelect.blur();
});
btnExitFocus?.addEventListener("click", () => {
  applyLayoutMode(layoutBeforeTheater);
});

// Any top-bar/settings select owns arrow keys while focused. Once the user has
// changed a value, release focus so the board's history navigation works again.
document.addEventListener("change", (event) => {
  const target = event.target as HTMLElement | null;
  if (target?.tagName === "SELECT" && target.closest(".topbar, .settings-panel")) {
    (target as HTMLSelectElement).blur?.();
  }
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
settingWakeLock.addEventListener("change", () => {
  wakeLockEnabled = settingWakeLock.checked;
  persistWakeLockEnabled(wakeLockEnabled);
  if (!wakeLockEnabled) void setWakeLock(false);
  renderWakeLockStatus(null);
});
settingMoveSounds.checked = moveSoundsEnabled();
settingMoveSounds.addEventListener("change", () => {
  setMoveSoundsEnabled(settingMoveSounds.checked);
});
btnTestMoveSound.addEventListener("click", () => {
  prepareMoveSound();
  playMoveSound();
  window.setTimeout(() => playMoveSound(true), 160);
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
        inPreview: Boolean(boardSession.previewFen), locked: isPlayView(),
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

/* ---------- active-session persistence across reloads ---------- */

function sessionStore(): SessionStorage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

/** Stable shape: while running, the absolute deadline is authoritative. */
function sessionClock(): SessionClock {
  const running = clock.running && clock.deadlineAt !== null;
  return {
    initialSeconds: clock.initialSeconds,
    incrementSeconds: clock.incrementSeconds,
    whiteRemainingMs: clock.whiteRemainingMs,
    blackRemainingMs: clock.blackRemainingMs,
    active: clock.active,
    winner: clock.winner,
    running,
    deadlineAt: running ? clock.deadlineAt : null,
  };
}

function currentSessionSnapshot(): SessionSnapshot {
  const mode: SessionSnapshot["mode"] = activeGameId
    ? "review"
    : isPlayView()
      ? "play"
      : "analysis";
  const live = mode === "play" ? playGame : game;
  const snapshot = live?.snapshot();
  return {
    version: 1,
    mode,
    pgn:
      mode !== "play" &&
      (game.getHistory().length > 0 ||
        game.snapshot().startFen !== STANDARD_FEN)
        ? game.exportFullPgn()
        : null,
    cursor: snapshot?.cursor ?? 0,
    activeGameId,
    playGameId,
    playEnabled,
    playerColor,
    savedBoardOrientation,
    activeSideTab,
    currentSavedName,
    whiteName: saveWhite.value,
    blackName: saveBlack.value,
    result: saveResult.value,
    clock: sessionClock(),
    clockPausedByUser,
    clockWinner,
    clockPausedBeforePlay,
    reviewReturn,
    play:
      mode === "play" && playGame
        ? {
            pgn: playGame.exportFullPgn(),
            playGameId,
            playMode,
            playHumanColor,
            playPlayerLevel,
            playOpponentLevel,
            resumeClock: playResumeClock,
            resumeMoveCount: playResumeMoveCount,
          }
        : null,
  };
}

/** Synchronous flush used by pagehide/visibilitychange. */
function persistSessionNow(): void {
  if (!sessionReady) return;
  if (sessionSaveTimer !== null) {
    clearTimeout(sessionSaveTimer);
    sessionSaveTimer = null;
  }
  try {
    const snapshot = currentSessionSnapshot();
    const payload = JSON.stringify(snapshot);
    if (payload === lastSessionPayload) return;
    if (writeSessionSnapshot(sessionStore(), snapshot)) {
      lastSessionPayload = payload;
    }
  } catch {
    // Persistence is best-effort; it must never break rendering or unloading.
  }
}

/** Debounced so selection/rendering churn does not write on every frame. */
function scheduleSessionSave(): void {
  if (!sessionReady || sessionSaveTimer !== null) return;
  sessionSaveTimer = setTimeout(() => {
    sessionSaveTimer = null;
    persistSessionNow();
  }, 150);
}

function clockFromSession(value: SessionClock | null): ClockState | null {
  if (!value) return null;
  const saved = normalizeSavedClock(value);
  if (!saved) return null;
  const deadlineAt = value.running ? value.deadlineAt : null;
  const running = deadlineAt !== null;
  return {
    ...saved,
    running,
    deadlineAt: running ? deadlineAt : null,
  };
}

/**
 * Restore the last active session. Returns false when there is nothing valid
 * to restore; a corrupt document is discarded rather than half-applied.
 */
function restoreSessionSnapshot(): boolean {
  const store = sessionStore();
  const snapshot = readSessionSnapshot(store);
  if (!snapshot) {
    sessionReady = true;
    return false;
  }

  // Validate PGN before mutating any UI state. The probe is reused for play.
  let playTarget: ChessGame | null = null;
  let mainPgn: string | null = null;
  try {
    if (snapshot.mode === "play" && snapshot.play) {
      playTarget = new ChessGame();
      playTarget.importPgn(snapshot.play.pgn);
    } else if (snapshot.pgn) {
      const probe = new ChessGame();
      probe.importPgn(snapshot.pgn);
      mainPgn = snapshot.pgn;
    }
  } catch {
    clearSessionSnapshot(store);
    sessionReady = true;
    return false;
  }

  saveWhite.value = snapshot.whiteName || T(lang, "سفید", "White");
  saveBlack.value = snapshot.blackName || T(lang, "سیاه", "Black");
  saveResult.value = snapshot.result;
  currentSavedName = snapshot.currentSavedName;
  activeSideTab = snapshot.activeSideTab;
  playerColor = normalizePlayerColor(snapshot.playerColor);
  savedBoardOrientation = snapshot.savedBoardOrientation;
  clockPausedByUser = snapshot.clockPausedByUser;
  clockWinner = snapshot.clockWinner;
  clockPausedBeforePlay = snapshot.clockPausedBeforePlay;
  const restoredClock = clockFromSession(snapshot.clock);

  if (snapshot.mode === "play" && snapshot.play && playTarget) {
    activeGameId = null;
    playEnabled = true;
    playGame = playTarget;
    playGameId = snapshot.play.playGameId;
    playMode = snapshot.play.playMode;
    playHumanColor = snapshot.play.playHumanColor;
    playPlayerLevel = snapshot.play.playPlayerLevel;
    playOpponentLevel = snapshot.play.playOpponentLevel;
    playResumeClock = snapshot.play.resumeClock;
    playResumeMoveCount = snapshot.play.resumeMoveCount;
    playArrows = [];
    playMessage = "";
    playBusy = false;
    applySession({
      activeGameId: null,
      playGameId: snapshot.play.playGameId,
      playEnabled: true,
    });
    savedBoardOrientation = null;
    activeSideTab = "history";
    clock =
      restoredClock ??
      createClockForSide(
        preferredClockConfig,
        playTarget.snapshot().turn,
        Date.now(),
      );
    clockWinner = clock.winner;
    clockPausedByUser = !clock.running || Boolean(clock.winner);
  } else {
    activeGameId = snapshot.activeGameId;
    playEnabled = false;
    playGame = null;
    playGameId = null;
    if (mainPgn) {
      game.importPgn(mainPgn);
      game.goToPly(Math.min(snapshot.cursor, game.getHistory().length));
    } else {
      game.newGame();
    }
    clock =
      restoredClock ??
      createClockForSide(
        preferredClockConfig,
        game.snapshot().turn,
        Date.now(),
      );
    clockWinner = snapshot.clockWinner ?? clock.winner;
    savedBoardOrientation = snapshot.savedBoardOrientation;
    reviewReturn = snapshot.reviewReturn;
    applySession({
      activeGameId: snapshot.activeGameId,
      playGameId: null,
      playEnabled: false,
    });
  }

  resetGameAnalysis(false);
  clearSelection();
  exitPreview();
  lastSessionPayload = null;
  sessionReady = true;
  return true;
}

function openFenDialog(): void {
  if (!fenModal || !fenInput) return;
  const source = playEnabled ? playReviewGame ?? playGame ?? game : game;
  fenInput.value = source.getFen();
  if (fenError) {
    fenError.hidden = true;
    fenError.textContent = "";
  }
  fenModal.hidden = false;
  fenInput.focus();
  fenInput.select();
}

function closeFenDialog(): void {
  if (fenModal) fenModal.hidden = true;
}

async function loadFenFromDialog(): Promise<void> {
  if (!fenInput) return;
  const fen = fenInput.value.trim();
  const fail = (fa: string, en: string): void => {
    if (!fenError) return;
    fenError.textContent = T(lang, fa, en);
    fenError.hidden = false;
  };
  if (!fen) {
    fail("FEN را وارد کنید.", "Enter a FEN.");
    return;
  }
  try {
    // Same authority as ChessGame.loadFen; reject before stopping Play.
    new Chess(fen);
  } catch {
    fail("FEN نامعتبر است. شش فیلد معتبر وارد کنید.", "Invalid FEN. Enter six valid fields.");
    return;
  }

  if (playEnabled) await exitPlayMode();
  activeGameId = null;
  playEnabled = false;
  playGame = null;
  playReviewGame = null;
  playGameId = null;
  reviewReturn = null;
  currentSavedName = null;
  savedBoardOrientation = null;

  try {
    game.loadFen(fen);
    clearUserArrows();
  } catch {
    fail("FEN نامعتبر است. شش فیلد معتبر وارد کنید.", "Invalid FEN. Enter six valid fields.");
    return;
  }

  applySession({ activeGameId: null, playGameId: null, playEnabled: false });
  clock = createClockForSide(
    preferredClockConfig,
    game.snapshot().turn,
    Date.now(),
  );
  clockPausedByUser = true;
  clockWinner = null;
  saveResult.value = "*";
  resetGameAnalysis();
  clearSelection();
  exitPreview();
  applySideTab("analysis");
  closeFenDialog();
  renderAll();
  void requestAnalysis();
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

btnSetFen?.addEventListener("click", openFenDialog);
btnFenCancel?.addEventListener("click", closeFenDialog);
btnFenLoad?.addEventListener("click", () => {
  void loadFenFromDialog();
});
fenModal?.addEventListener("click", (event) => {
  if (event.target === fenModal) closeFenDialog();
});
fenInput?.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    void loadFenFromDialog();
  }
});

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

// Recreate the last active game/mode before the first render.
restoreSessionSnapshot();

updateTimeControlUi();
applyBoardSkin();
applyBoardDisplay();
applyLayoutMode(layoutMode, false);
applyTheme(themeMode, false);
gameAnalysisModeSelect.value = gameAnalysisMode;
applyStaticLanguage(lang);
syncDefaultNames();
renderLangSwitch();
applySideTab(activeSideTab);
renderAll();
initDiagnostics();
startClockTicker();
void loadSavedGames();
void checkEngineStatus();
void refreshWakeLockStatus();
if (isPlayView()) {
  // Resuming a live play session: let the engine take its next turn (or show
  // suggestions); never analyse the separate review/analysis game behind it.
  const snapshot = playGame?.snapshot();
  if (snapshot && !snapshot.isGameOver && !clockWinner) {
    void startPlaySearch(
      playMode === "ai" && snapshot.turn !== playHumanColor,
    );
  }
} else {
  void requestAnalysis();
  if (activeGameId) void loadCachedGameAnalysis(activeGameId);
}

// Flush the active session on real page exits, not just after the debounce.
window.addEventListener("pagehide", () => persistSessionNow());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) persistSessionNow();
});

// Progressive Web App: register the local service worker for offline UI.
// Registration failures (unsupported browser, non-secure context) are harmless.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => {
      // The app stays fully functional without the service worker.
    });
  });
}

