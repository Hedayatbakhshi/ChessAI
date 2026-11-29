import { afterAll, expect, test } from "bun:test";
import {
  EMPTY_EVAL,
  engineEvalView,
  evalPercent,
  reviewedEvalView,
  scoreText,
  whiteScorePercent,
  whiteScoreText,
} from "../web/evalView";
import { statusView } from "../web/statusView";
import { installDom, removeDom } from "./dom";

const page = installDom();
const { cleanup, render } = await import("@testing-library/preact");
const { StatusLine } = await import("../web/components/StatusLine");
const { EvalBar } = await import("../web/components/EvalBar");

afterAll(() => {
  cleanup();
  removeDom(page);
});

/* ---------- status ---------- */

test("status text covers turn, check, mate, stalemate and draw", () => {
  const base = { preview: false, previewTitle: "", clockWinner: null, turn: "w" as const };

  expect(statusView({ ...base, status: "playing" })).toEqual({
    text: "نوبت سفید",
    className: "status playing",
  });
  expect(statusView({ ...base, status: "check" }).text).toBe("کیش — نوبت سفید");
  expect(statusView({ ...base, status: "checkmate" }).text).toBe("کیش و مات — سیاه برنده");
  expect(statusView({ ...base, status: "stalemate" }).text).toBe("پات — تساوی");
  expect(statusView({ ...base, status: "draw" }).text).toBe("تساوی");
});

test("preview and timeout take precedence over the move status", () => {
  expect(
    statusView({
      preview: true,
      previewTitle: "خط پیشنهادی",
      clockWinner: "b",
      turn: "w",
      status: "check",
    }),
  ).toEqual({ text: "در حال مشاهده: خط پیشنهادی", className: "status preview" });

  expect(
    statusView({
      preview: false,
      previewTitle: "",
      clockWinner: "b",
      turn: "w",
      status: "playing",
    }),
  ).toEqual({ text: "پایان زمان — سیاه برنده", className: "status timeout" });
});

test("the status line renders text, never injected markup", () => {
  const { container } = render(<StatusLine text="<b>کیش</b>" />);
  expect(container.textContent).toBe("<b>کیش</b>");
  expect(container.querySelector("b")).toBeNull();
});

/* ---------- eval ---------- */

test("scores are formatted from White's perspective", () => {
  expect(whiteScoreText({ kind: "cp", value: 125 })).toBe("+1.25");
  expect(whiteScoreText({ kind: "cp", value: -80 })).toBe("-0.80");
  expect(whiteScoreText({ kind: "mate", value: 3 })).toBe("+M3");
  expect(whiteScoreText({ kind: "mate", value: -2 })).toBe("-M2");
  expect(whiteScorePercent({ kind: "cp", value: 0 })).toBe(50);
  expect(whiteScorePercent({ kind: "cp", value: 99_999 })).toBe(94);

  expect(scoreText({ kind: "cp", value: 40 }, "w").white).toBe("+0.40");
  expect(scoreText({ kind: "cp", value: 40 }, "b").white).toBe("-0.40");
  expect(scoreText({ kind: "mate", value: 2 }, "b").white).toBe("-M2");
});

test("eval percent stays visible and mate lines pin the bar", () => {
  expect(evalPercent(undefined, "w")).toBe(50);
  expect(evalPercent({ kind: "cp", value: 0 }, "b")).toBe(50);
  expect(evalPercent({ kind: "mate", value: 1 }, "w")).toBe(94);
  expect(evalPercent({ kind: "mate", value: 1 }, "b")).toBe(6);
  expect(engineEvalView({ kind: "cp", value: 100 }, "b").label).toBe("-1.00");
  expect(engineEvalView({ kind: "cp", value: 100 }, "b").percent).toBeCloseTo(46.5, 5);
});

test("a stored White score is used directly on review", () => {
  expect(reviewedEvalView({ kind: "cp", value: 60 }).label).toBe("+0.60");
  expect(reviewedEvalView({ kind: "cp", value: 60 }).percent).toBeCloseTo(52.1, 5);
  expect(EMPTY_EVAL).toEqual({ percent: 50, label: "—" });
});

test("the eval bar paints the white share and the numeric label", () => {
  const { container, rerender } = render(<EvalBar percent={70} label="+1.40" />);
  const fill = container.querySelector("#eval-white");
  expect(fill?.getAttribute("class")).toBe("eval-white");
  expect((fill as HTMLElement).style.height).toBe("70%");
  expect(container.querySelector("#eval-label")?.textContent).toBe("+1.40");
  expect(container.querySelector(".eval-black")).not.toBeNull();
  expect(container.querySelector(".eval-mid")).not.toBeNull();

  rerender(<EvalBar percent={50} label="—" />);
  expect((container.querySelector("#eval-white") as HTMLElement).style.height).toBe("50%");
  expect(container.querySelector("#eval-label")?.textContent).toBe("—");
});
