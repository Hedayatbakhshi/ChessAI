import { afterAll, expect, test } from "bun:test";
import { ChessGame } from "../src/chess/browser";
import { boardViewModel } from "../web/boardViewModel";
import type { BoardArrow } from "../web/components/Board";
import { installDom, removeDom } from "./dom";

const page = installDom();
const { cleanup, render } = await import("@testing-library/preact");
const { Board } = await import("../web/components/Board");

afterAll(() => {
  cleanup();
  removeDom(page);
});

const pieceSrc = (color: string, type: string) => `/assets/pieces/${color}${type}.svg`;

function squares(overrides: Partial<Parameters<typeof boardViewModel>[0]> = {}) {
  const game = new ChessGame();
  return boardViewModel({
    board: game.getBoard(),
    playerColor: "w",
    selected: null,
    targets: [],
    preview: false,
    currentMove: null,
    inCheck: false,
    turn: "w",
    ...overrides,
  });
}

test("the board renders 64 ordered squares with pieces and coordinates", () => {
  const { container } = render(<Board squares={squares()} pieceSrc={pieceSrc} arrows={[]} />);
  const nodes = [...container.querySelectorAll("[data-square]")];

  expect(nodes).toHaveLength(64);
  expect(nodes[0]!.getAttribute("data-square")).toBe("a8");
  expect(nodes[63]!.getAttribute("data-square")).toBe("h1");

  const a8 = nodes[0]!;
  expect(a8.classList.contains("square")).toBe(true);
  expect(a8.classList.contains("light")).toBe(true);
  expect(a8.querySelector("img")?.getAttribute("src")).toBe("/assets/pieces/br.svg");
  expect(a8.querySelector("img")?.getAttribute("alt")).toBe("رخ سیاه");
  // The left column carries ranks and the bottom row carries files.
  expect(a8.querySelector(".coord.file")).toBeNull();
  expect(a8.querySelector(".coord.rank")?.textContent).toBe("8");

  const h1 = nodes[63]!;
  expect(h1.querySelector(".coord.file")?.textContent).toBe("h");
  expect(h1.querySelector(".coord.rank")).toBeNull();
  expect(h1.querySelector("img")?.getAttribute("src")).toBe("/assets/pieces/wr.svg");
});

test("selection, targets, the last move and check use the view classes", () => {
  const { container } = render(
    <Board
      squares={squares({
        selected: "e2",
        targets: ["e2e3", "e2e4"],
        currentMove: { from: "e7", to: "e5" },
        inCheck: true,
        turn: "b",
      })}
      pieceSrc={pieceSrc}
      arrows={[]}
    />,
  );

  const e2 = container.querySelector("[data-square='e2']")!;
  const e3 = container.querySelector("[data-square='e3']")!;
  const e4 = container.querySelector("[data-square='e4']")!;
  const e5 = container.querySelector("[data-square='e5']")!;
  const d2 = container.querySelector("[data-square='d2']")!;
  const e8 = container.querySelector("[data-square='e8']")!;

  expect(e2.classList.contains("selected")).toBe(true);
  expect(e3.classList.contains("target")).toBe(true);
  expect(e4.classList.contains("target")).toBe(true);
  expect(d2.classList.contains("target")).toBe(false);
  expect(e5.classList.contains("last-move")).toBe(true);
  expect(e8.classList.contains("check")).toBe(true);
});

test("orientation is already applied by the view model and stays in data-square", () => {
  const { container } = render(
    <Board squares={squares({ playerColor: "b" })} pieceSrc={pieceSrc} arrows={[]} />,
  );
  const nodes = [...container.querySelectorAll("[data-square]")];

  expect(nodes[0]!.getAttribute("data-square")).toBe("h1");
  expect(nodes[63]!.getAttribute("data-square")).toBe("a8");
  // The real square keeps its real name even when displayed flipped.
  expect(nodes[0]!.querySelector("img")?.getAttribute("src")).toBe("/assets/pieces/wr.svg");
});

test("analysis arrows render one marker and one line per move", () => {
  const arrows: BoardArrow[] = [
    { x1: 450, y1: 650, x2: 450, y2: 450, color: "#4ade80", marker: "arrow-0" },
    { x1: 350, y1: 650, x2: 350, y2: 450, color: "#facc15", marker: "arrow-1" },
  ];
  const { container } = render(<Board squares={squares()} pieceSrc={pieceSrc} arrows={arrows} />);

  const svg = container.querySelector("svg.arrows");
  expect(svg).not.toBeNull();
  expect(svg?.getAttribute("viewBox")).toBe("0 0 800 800");
  expect(container.querySelectorAll("marker")).toHaveLength(2);
  expect(container.querySelector("#arrow-0 path")?.getAttribute("fill")).toBe("#4ade80");
  const lines = [...container.querySelectorAll("line")];
  expect(lines).toHaveLength(2);
  expect(lines[0]!.getAttribute("marker-end")).toBe("url(#arrow-0)");
  expect(lines[1]!.getAttribute("stroke")).toBe("#facc15");
});

test("no arrows means no overlay svg in the board", () => {
  const { container } = render(<Board squares={squares()} pieceSrc={pieceSrc} arrows={[]} />);
  expect(container.querySelector("svg.arrows")).toBeNull();
});

test("knight arrows render an L-shaped path", () => {
  const arrows: BoardArrow[] = [
    {
      x1: 650,
      y1: 750,
      x2: 550,
      y2: 250,
      via: { x: 650, y: 250 },
      color: "#f59e0b",
      marker: "user-arrow-0",
    },
  ];
  const { container } = render(
    <Board squares={squares()} pieceSrc={pieceSrc} arrows={arrows} />,
  );
  const path = container.querySelector('path[marker-end="url(#user-arrow-0)"]');
  expect(path).not.toBeNull();
  expect(path?.getAttribute("d")).toBe("M650 750 L650 250 L550 250");
});

test("board arrows use the slimmer shaft and smaller head", () => {
  const arrows: BoardArrow[] = [
    { x1: 450, y1: 650, x2: 450, y2: 450, color: "#4ade80", marker: "arrow-0" },
  ];
  const { container } = render(
    <Board squares={squares()} pieceSrc={pieceSrc} arrows={arrows} />,
  );
  const line = container.querySelector("line");
  const marker = container.querySelector("marker");
  expect(line?.getAttribute("stroke-width")).toBe("8");
  expect(marker?.getAttribute("markerWidth")).toBe("4.4");
  expect(marker?.querySelector("path")?.getAttribute("d")).toBe("M0 1 L10 5 L0 9 z");
});
