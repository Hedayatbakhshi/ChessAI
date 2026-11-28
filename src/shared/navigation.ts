/**
 * Single source of truth for the four move-navigation controls.
 *
 * Both the toolbar buttons (ابتدا/قبلی/بعدی/پایان) and the review-bar buttons
 * must reflect the SAME position. `disabled` values mean "cannot navigate".
 * A preview position still allows going back to the analysed game, so "prev"
 * stays available there. Play mode locks navigation: moves are made by the
 * players, not by browsing history.
 */
export type NavigationInput = {
  cursor: number;
  moveCount: number;
  inPreview?: boolean;
  locked?: boolean;
};

export type NavigationDisabled = {
  first: boolean;
  prev: boolean;
  next: boolean;
  last: boolean;
};

export function navigationDisabled(input: NavigationInput): NavigationDisabled {
  if (input.locked) {
    return { first: true, prev: true, next: true, last: true };
  }
  const atStart = !Number.isFinite(input.cursor) || input.cursor <= 0;
  const atEnd =
    !Number.isFinite(input.moveCount) ||
    input.cursor >= input.moveCount;
  return {
    first: atStart,
    // Leaving a preview is always possible, even at the first move.
    prev: atStart && !input.inPreview,
    next: atEnd,
    last: atEnd,
  };
}
