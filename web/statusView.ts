/**
 * Pure status-line model. Chooses the one line of state text and the class the
 * controller puts on the host; no DOM and no Preact.
 */
import type { GameSnapshot, Side } from "../src/chess/browser";

export type StatusView = {
  text: string;
  className: string;
};

function sideName(side: Side): string {
  return side === "w" ? "سفید" : "سیاه";
}

export function statusView(input: {
  preview: boolean;
  previewTitle: string;
  clockWinner: Side | null;
  turn: Side;
  status: GameSnapshot["status"];
}): StatusView {
  if (input.preview) {
    return {
      text: `در حال مشاهده: ${input.previewTitle}`,
      className: "status preview",
    };
  }
  if (input.clockWinner) {
    return {
      text: `پایان زمان — ${sideName(input.clockWinner)} برنده`,
      className: "status timeout",
    };
  }

  let text = `نوبت ${sideName(input.turn)}`;
  if (input.status === "check") text = `کیش — نوبت ${sideName(input.turn)}`;
  else if (input.status === "checkmate") {
    text = `کیش و مات — ${sideName(input.turn === "w" ? "b" : "w")} برنده`;
  } else if (input.status === "stalemate") text = "پات — تساوی";
  else if (input.status === "draw") text = "تساوی";

  return { text, className: `status ${input.status}` };
}
