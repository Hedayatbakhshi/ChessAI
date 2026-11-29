/**
 * Board interaction session: selection, legal move targets and engine-line
 * preview. Deliberately free of the DOM and of Preact so the existing renderer
 * can keep its behaviour while the state moves out of app.ts.
 */
import type { Side } from "../src/chess/browser";

export type Preview = {
  fen: string;
  pv: string[];
  title: string;
};

export type BoardSession = {
  readonly selected: string | null;
  readonly targets: readonly string[];
  readonly previewFen: string | null;
  readonly previewPv: readonly string[];
  readonly previewTitle: string;
  /** Select a square with the legal targets reported by chess.js. */
  select(square: string, targets: readonly string[]): void;
  clearSelection(): void;
  showPreview(preview: Preview): void;
  exitPreview(): void;
};

export function createBoardSession(): BoardSession {
  let selected: string | null = null;
  let targets: readonly string[] = [];
  let preview: Preview | null = null;

  return {
    get selected() {
      return selected;
    },
    get targets() {
      return targets;
    },
    get previewFen() {
      return preview?.fen ?? null;
    },
    get previewPv() {
      return preview?.pv ?? [];
    },
    get previewTitle() {
      return preview?.title ?? "";
    },
    select(square, nextTargets) {
      selected = square;
      targets = [...nextTargets];
    },
    clearSelection() {
      if (selected === null && targets.length === 0) return;
      selected = null;
      targets = [];
    },
    showPreview(next) {
      preview = next;
      selected = null;
      targets = [];
    },
    exitPreview() {
      if (preview === null) return;
      preview = null;
    },
  };
}

/**
 * A saved game keeps its own orientation; everywhere else the board follows the
 * player colour. Reading a record must never flip every other game.
 */
export function sessionOrientation(input: {
  activeGameId: string | null;
  savedBoardOrientation: Side | null;
  playerColor: Side;
}): Side {
  return input.activeGameId && input.savedBoardOrientation
    ? input.savedBoardOrientation
    : input.playerColor;
}
