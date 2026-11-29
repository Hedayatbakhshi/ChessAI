/**
 * One player bar. The controller keeps the host element, its `active` class
 * and the 200ms clock tick; Preact owns only the bar's inner markup.
 */
import type { Side } from "../../src/chess/browser";

export type PlayerBarProps = {
  side: Side;
  name: string;
  clock: string;
  state: string;
  /** Localized "White"/"Black" caption under the player name. */
  sideLabel?: string;
};

const AVATARS: Record<Side, string> = { b: "♟", w: "♙" };

export function PlayerBar({ side, name, clock, state, sideLabel = "" }: PlayerBarProps) {
  return (
    <>
      <span class={`avatar ${side === "b" ? "black" : "white"}-avatar`}>{AVATARS[side]}</span>
      <div class="player-info">
        <strong>{name}</strong>
        {sideLabel ? <span class="player-side">{sideLabel}</span> : null}
      </div>
      {state ? <span class="player-state">{state}</span> : null}
      <span class="player-time" data-clock={side} dir="ltr">
        {clock}
      </span>
    </>
  );
}
