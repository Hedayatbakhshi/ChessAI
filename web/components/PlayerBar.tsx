/**
 * One player bar. The existing controller keeps the host element, its `active`
 * class and the 200ms clock tick; Preact owns only the bar's inner markup.
 */
import type { Side } from "../../src/chess/browser";

export type PlayerBarProps = {
  side: Side;
  name: string;
  clock: string;
  state: string;
};

const AVATARS: Record<Side, string> = { b: "♟", w: "♙" };

export function PlayerBar({ side, name, clock, state }: PlayerBarProps) {
  return (
    <>
      <span class={`avatar ${side === "b" ? "black" : "white"}-avatar`}>{AVATARS[side]}</span>
      <div class="player-info">
        <strong>{name}</strong>
        <span class="player-time" data-clock={side} dir="ltr">
          {clock}
        </span>
      </div>
      <span class="player-state">{state}</span>
    </>
  );
}
