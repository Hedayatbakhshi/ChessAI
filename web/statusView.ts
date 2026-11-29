/**
 * Pure status-line model. Chooses the one line of state text and the class the
 * controller puts on the host; no DOM and no Preact.
 */
import type { GameSnapshot, Side } from "../src/chess/browser";
import { T, sideName, type Lang } from "./i18n";

export type StatusView = {
  text: string;
  className: string;
};

export function statusView(input: {
  preview: boolean;
  previewTitle: string;
  clockWinner: Side | null;
  turn: Side;
  status: GameSnapshot["status"];
  lang?: Lang;
}): StatusView {
  const lang = input.lang ?? "fa";
  if (input.preview) {
    return {
      text: T(lang, `در حال مشاهده: ${input.previewTitle}`, `Previewing: ${input.previewTitle}`),
      className: "status preview",
    };
  }
  if (input.clockWinner) {
    return {
      text: T(
        lang,
        `پایان زمان — ${sideName(lang, input.clockWinner)} برنده`,
        `Time out — ${sideName(lang, input.clockWinner)} wins`,
      ),
      className: "status timeout",
    };
  }

  let text = T(lang, `نوبت ${sideName(lang, input.turn)}`, `${sideName(lang, input.turn)} to move`);
  if (input.status === "check") {
    text = T(
      lang,
      `کیش — نوبت ${sideName(lang, input.turn)}`,
      `Check — ${sideName(lang, input.turn)} to move`,
    );
  } else if (input.status === "checkmate") {
    const winner = input.turn === "w" ? "b" : "w";
    text = T(
      lang,
      `کیش و مات — ${sideName(lang, winner)} برنده`,
      `Checkmate — ${sideName(lang, winner)} wins`,
    );
  } else if (input.status === "stalemate") {
    text = T(lang, "پات — تساوی", "Stalemate — Draw");
  } else if (input.status === "draw") {
    text = T(lang, "تساوی", "Draw");
  }

  return { text, className: `status ${input.status}` };
}
