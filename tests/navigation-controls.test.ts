import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ChessGame } from "../src/chess/game";
import { navigationDisabled } from "../src/shared/navigation";

// Move counters use Western digits throughout the current UI.
const fa = (text: string): string => text;

/* ---------- pure state contract ---------- */

test("navigation disabled table for start, middle and end of a game", () => {
  expect(navigationDisabled({ cursor: 0, moveCount: 8 })).toEqual({
    first: true, prev: true, next: false, last: false,
  });
  expect(navigationDisabled({ cursor: 4, moveCount: 8 })).toEqual({
    first: false, prev: false, next: false, last: false,
  });
  expect(navigationDisabled({ cursor: 8, moveCount: 8 })).toEqual({
    first: false, prev: false, next: true, last: true,
  });
});

test("navigation controls have a single authoritative writer", () => {
  const view = readFileSync("web/toolbarView.ts", "utf8");
  expect(view).toContain("navigationDisabled(");
  const app = readFileSync("web/app.ts", "utf8");
  const toolbar = app.slice(
    app.indexOf("function renderToolbar"),
    app.indexOf("/** Review navigation"),
  );
  expect(toolbar).toContain("toolbarView(");
  expect(toolbar).toContain("reviewFirst.disabled = view.nav.first");
  const play = app.slice(
    app.indexOf("function renderPlayAll"),
    app.indexOf("function stopPlayPolling"),
  );
  // A stale play render must not overwrite the review navigation state.
  expect(play).toContain("if (!isPlayView()) return;");
  expect(play).not.toContain("btn-prev\").disabled = true");
  const css = readFileSync("web/styles.css", "utf8");
  expect(css).toContain(".preview-bar[hidden] { display: none; }");
  expect(css).toContain("touch-action: manipulation");
});

test("preview keeps the back control and play mode locks all four", () => {
  expect(navigationDisabled({ cursor: 0, moveCount: 8, inPreview: true }).prev).toBe(false);
  expect(navigationDisabled({ cursor: 4, moveCount: 8, locked: true })).toEqual({
    first: true, prev: true, next: true, last: true,
  });
});

test("a new game can be walked back and forward without an empty move list", () => {
  const game = new ChessGame();
  for (const uci of ["e2e4", "e7e5", "g1f3"]) expect(game.playMove(uci).ok).toBe(true);
  const snapshot = () => game.snapshot();
  const state = () => navigationDisabled({
    cursor: snapshot().cursor,
    moveCount: snapshot().moves.length,
  });

  expect(state()).toEqual({ first: false, prev: false, next: true, last: true });
  expect(game.undo().ok).toBe(true);
  expect(state()).toEqual({ first: false, prev: false, next: false, last: false });
  expect(game.redo().ok).toBe(true);
  game.goToPly(0);
  expect(state()).toEqual({ first: true, prev: true, next: false, last: false });
  game.goToPly(3);
  expect(state().next).toBe(true);
});

/* ---------- minimal DOM execution of the real bundled UI ---------- */

class ClassList {
  private set = new Set<string>();
  add(...n: string[]) { n.forEach((v) => this.set.add(v)); }
  remove(...n: string[]) { n.forEach((v) => this.set.delete(v)); }
  toggle(name: string, force?: boolean) {
    const on = force === undefined ? !this.set.has(name) : force;
    if (on) this.set.add(name); else this.set.delete(name);
    return on;
  }
  contains(name: string) { return this.set.has(name); }
}

class FakeText {
  nodeType = 3;
  private value = "";
  textContent = "";
  parentNode: FakeElement | null = null;
  constructor(text: string) {
    this.data = text;
  }
  get data() { return this.value; }
  set data(text: string) {
    this.value = String(text);
    this.textContent = this.value;
  }
  get nextSibling(): FakeElement | FakeText | null {
    const parent = this.parentNode;
    if (!parent) return null;
    const index = parent.children.indexOf(this);
    return parent.children[index + 1] ?? null;
  }
  remove() { this.parentNode?.removeChild(this); }
}

class FakeElement {
  dataset: Record<string, string> = {};
  style: Record<string, string> = {};
  classList = new ClassList();
  attributes = new Map<string, string>();
  children: any[] = [];
  handlers = new Map<string, Array<(e: any) => void>>();
  parentNode: FakeElement | null = null;
  nodeType = 1;
  hidden = false;
  disabled = false;
  value = "";
  checked = false;
  textContent = "";
  // Present so Preact normalises `onClick` to the lowercase event name.
  onclick: ((event: any) => void) | null = null;
  private html = "";
  constructor(public id = "", public tagName = "DIV") {}
  get innerHTML() {
    if (this.html) return this.html;
    return this.children.map((child) => this.serializeChild(child)).join("");
  }
  set innerHTML(value: string) {
    this.html = String(value);
    this.children = [];
    for (const match of this.html.matchAll(/<button\b([^>]*)>/g)) {
      const child = new FakeElement("", "BUTTON");
      for (const attr of match[1]!.matchAll(/([\w-]+)="([^"]*)"/g)) {
        const name = attr[1]!;
        const value = attr[2]!;
        if (name.startsWith("data-")) {
          const key = name.slice(5).replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
          child.dataset[key] = value;
        } else child.attributes.set(name, value);
      }
      child.id = child.attributes.get("id") ?? "";
      this.children.push(child);
    }
  }
  private serializeChild(child: FakeElement | FakeText): string {
    if (child instanceof FakeText) return child.textContent;
    const attrs: string[] = [];
    for (const [name, value] of child.attributes) attrs.push(`${name}="${value}"`);
    for (const [key, value] of Object.entries(child.dataset)) {
      const name = `data-${key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)}`;
      attrs.push(`${name}="${value}"`);
    }
    const tag = child.tagName.toLowerCase();
    const open = `<${tag}${attrs.length ? ` ${attrs.join(" ")}` : ""}>`;
    return `${open}${child.innerHTML}</${tag}>`;
  }
  get firstChild() { return this.children[0] ?? null; }
  get childNodes() { return this.children; }
  get nextSibling(): any {
    const parent = this.parentNode;
    if (!parent) return null;
    const index = parent.children.indexOf(this);
    return parent.children[index + 1] ?? null;
  }
  appendChild<T extends FakeElement | FakeText>(child: T): T {
    child.parentNode = this;
    this.children.push(child);
    this.html = "";
    return child;
  }
  insertBefore<T extends FakeElement | FakeText>(child: T, before: FakeElement | FakeText | null): T {
    const index = before ? this.children.indexOf(before) : -1;
    child.parentNode = this;
    if (index === -1) this.children.push(child);
    else this.children.splice(index, 0, child);
    this.html = "";
    return child;
  }
  removeChild<T extends FakeElement | FakeText>(child: T): T {
    const index = this.children.indexOf(child);
    if (index !== -1) this.children.splice(index, 1);
    child.parentNode = null;
    return child;
  }
  remove() { this.parentNode?.removeChild(this); }
  setAttribute(name: string, value: string) {
    const text = String(value);
    if (name === "class") {
      this.className = text;
      this.classList = new ClassList();
      this.classList.add(...text.split(/\s+/).filter(Boolean));
      return;
    }
    if (name === "id") {
      this.id = text;
      return;
    }
    if (name.startsWith("data-")) {
      const key = name.slice(5).replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
      this.dataset[key] = text;
      return;
    }
    this.attributes.set(name, text);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
    if (name.startsWith("data-")) {
      const key = name.slice(5).replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
      delete this.dataset[key];
    }
  }
  getAttribute(name: string) { return this.attributes.get(name) ?? null; }
  addEventListener(type: string, handler: (e: any) => void) {
    this.handlers.set(type, [...(this.handlers.get(type) ?? []), handler]);
  }
  dispatch(type: string, target: FakeElement = this) {
    const event = { type, target, currentTarget: target, stopPropagation() {}, preventDefault() {} };
    for (const handler of this.handlers.get(type) ?? []) {
      handler.call(this, event);
    }
  }
  closest(selector: string): FakeElement | null {
    if (selector === "[data-action]") return this.dataset.action ? this : null;
    if (selector === "[data-ply]") return this.dataset.ply ? this : null;
    if (selector === "[data-square]") return this.dataset.square ? this : null;
    return selector.startsWith(".") && this.classList.contains(selector.slice(1)) ? this : null;
  }
  querySelectorAll(selector: string): FakeElement[] {
    if (selector === "[data-promo]" || selector === "[data-menu-item]") return [];
    return this.children.filter((child): child is FakeElement => child instanceof FakeElement && child.tagName === "BUTTON");
  }
  scrollIntoView() {}
  focus() {}
  click() { this.dispatch("click"); }
}

function makeGame(ucis: string[], name: string, orientation: "w" | "b" = "w") {
  const chess = new ChessGame();
  for (const uci of ucis) expect(chess.playMove(uci).ok).toBe(true);
  const payload = payloadFromGame(chess, { white: "الف", black: "ب", result: "*", name }, true);
  return {
    id: name === "game-a" ? "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" : "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    signature: "a".repeat(64),
    ...payload,
    name,
    playerColor: orientation,
    boardOrientation: orientation,
  };
}

const { payloadFromGame } = await import("../src/storage/pgn");

type Harness = {
  elements: Map<string, FakeElement>;
  open: (id: string) => void;
  get: (id: string) => FakeElement;
  navState: () => Record<string, boolean>;
  reviewInfo: () => string;
};

async function buildHarness(): Promise<Harness> {
  const gameA = makeGame(
    ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "e1g1", "f8c5"],
    "game-a",
    "b", // black at the bottom
  );
  const gameB = makeGame(["d2d4", "d7d5", "c1f4"], "game-b");
  const games = [gameA, gameB];

  const ids = [...readFileSync("web/index.html", "utf8").matchAll(/id="([^"]+)"/g)].map((m) => m[1]!);
  const elements = new Map<string, FakeElement>();
  for (const id of ids) elements.set(id, new FakeElement(id));

  const document = {
    getElementById: (id: string) => elements.get(id) ?? null,
    querySelectorAll: () => [],
    addEventListener() {},
    createElement: (tag: string) => new FakeElement("", tag.toUpperCase()),
    createElementNS: (_namespace: string, tag: string) => new FakeElement("", String(tag).toUpperCase()),
    createTextNode: (text: string) => new FakeText(text),
    body: new FakeElement("body", "BODY"),
    hidden: false,
  };
  const storage = new Map<string, string>();
  // This test asserts the Persian review labels; select the language explicitly
  // instead of depending on the app's default (English).
  storage.set("chessai.lang", "fa");
  const localStorage = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => { storage.set(key, String(value)); },
    removeItem: (key: string) => { storage.delete(key); },
  };
  const window = {
    setInterval: () => 1,
    clearInterval: () => {},
    addEventListener() {},
  };
  const responses: Record<string, unknown> = {
    "/api/status": { ok: true, connected: true, engine: { path: "stockfish" }, engineVersion: "Stockfish 19", bun: "1", error: null },
    "/api/wake-lock/status": { ok: true, wakeLock: { available: false, held: false } },
    "/api/games": { ok: true, games: games.map((game) => ({ ...game, moveCount: game.moves.length })) },
  };
  for (const game of games) responses[`/api/games/${game.id}`] = { ok: true, game };
  const fetchStub = async (input: string | URL | Request) => {
    const url = String(input);
    const body = responses[url] ?? { ok: true, lines: [], bestmove: null };
    return new Response(JSON.stringify(body), {
      status: body === undefined ? 404 : 200,
      headers: { "Content-Type": "application/json" },
    });
  };
  Object.assign(globalThis, { document, localStorage, window, fetch: fetchStub, navigator: {} });

  await import("../web/app.js");
  await Bun.sleep(40);

  const findById = (node: FakeElement, id: string): FakeElement | null => {
    if (node.id === id) return node;
    for (const child of node.children) {
      if (!(child instanceof FakeElement)) continue;
      const found = findById(child, id);
      if (found) return found;
    }
    return null;
  };
  // Preact replaces host children, so a rendered button is not the static one
  // created from index.html. Search live hosts first and fall back to the map.
  const get = (id: string): FakeElement => {
    for (const host of elements.values()) {
      for (const child of host.children) {
        if (!(child instanceof FakeElement)) continue;
        const found = findById(child, id);
        if (found) return found;
      }
    }
    return elements.get(id)!;
  };
  const navIds = ["btn-start", "btn-prev", "btn-next", "btn-current"];
  return {
    elements,
    get,
    open: (id: string) => {
      const list = get("saved-list");
      const button = list.children.find((child) => child.dataset.action === "open" && child.dataset.id === id);
      if (!button) throw new Error("open button missing for " + id);
      list.dispatch("click", button);
    },
    navState: () => Object.fromEntries(navIds.map((id) => [id, get(id).disabled])),
    reviewInfo: () => get("review-info").textContent,
  };
}

test(
  "saved game reopened from history: all four controls navigate with correct disabled states",
  async () => {
    const ui = await buildHarness();
    const a = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const b = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

    ui.open(a);
    await Bun.sleep(60);
    // At the end of the saved game: back is available, forward is not.
    expect(ui.get("review-bar").hidden).toBe(false);
    expect(ui.get("board-column").classList.contains("flipped")).toBe(true); // black stays at bottom
    expect(ui.get("setting-player-color").value).toBe("b");
    expect((ui.get("move-list").innerHTML.match(/data-ply=/g) ?? []).length).toBe(8);
    expect(ui.navState()).toEqual({
      "btn-start": false, "btn-prev": false, "btn-next": true, "btn-current": true,
    });
    expect(ui.reviewInfo()).toContain(fa("حرکت 8 از 8"));

    // Touch-equivalent clicks really reach the handlers.
    ui.get("btn-prev").click();
    expect(ui.reviewInfo()).toContain(fa("حرکت 7 از 8"));
    expect(ui.get("board-column").classList.contains("flipped")).toBe(true);
    expect(ui.navState()).toEqual({
      "btn-start": false, "btn-prev": false, "btn-next": false, "btn-current": false,
    });
    ui.get("btn-prev").click();
    ui.get("btn-prev").click();
    expect(ui.reviewInfo()).toContain(fa("حرکت 5 از 8"));
    ui.get("btn-next").click();
    expect(ui.reviewInfo()).toContain(fa("حرکت 6 از 8"));
    ui.get("btn-start").click();
    expect(ui.reviewInfo()).toContain(fa("حرکت 0 از 8"));
    expect(ui.navState()).toEqual({
      "btn-start": true, "btn-prev": true, "btn-next": false, "btn-current": false,
    });
    ui.get("btn-current").click();
    expect(ui.reviewInfo()).toContain(fa("حرکت 8 از 8"));

    // The review-bar buttons stay in sync with the toolbar buttons.
    const pairs = [
      ["review-first", "btn-start"],
      ["review-prev", "btn-prev"],
      ["review-next", "btn-next"],
      ["review-last", "btn-current"],
    ] as const;
    for (const [reviewId, toolbarId] of pairs) {
      expect(ui.get(reviewId).disabled).toBe(ui.navState()[toolbarId]);
    }

    // Opening a second saved game must not leak the first one's history.
    ui.open(b);
    await Bun.sleep(60);
    expect((ui.get("move-list").innerHTML.match(/data-ply=/g) ?? []).length).toBe(3);
    expect(ui.get("board-column").classList.contains("flipped")).toBe(false); // white at bottom
    expect(ui.get("setting-player-color").value).toBe("w");
    expect(ui.get("move-list").innerHTML).toContain("Bf4"); // game B's last move
    expect(ui.get("move-list").innerHTML).not.toContain("Bc5"); // game A's last move
    expect(ui.reviewInfo()).toContain(fa("حرکت 3 از 3"));
    expect(ui.navState()["btn-next"]).toBe(true);
    ui.get("btn-prev").click();
    expect(ui.reviewInfo()).toContain(fa("حرکت 2 از 3"));
    expect(ui.navState()).toEqual({
      "btn-start": false, "btn-prev": false, "btn-next": false, "btn-current": false,
    });

    // Returning from Play mode to a saved game must restore navigation.
    ui.get("setting-play-enabled").checked = true;
    ui.get("setting-play-enabled").dispatch("change");
    await Bun.sleep(20);
    expect(ui.navState()).toEqual({
      "btn-start": true, "btn-prev": true, "btn-next": true, "btn-current": true,
    });
    ui.open(a);
    await Bun.sleep(60);
    expect(ui.get("setting-play-enabled").checked).toBe(false);
    expect(ui.navState()["btn-start"]).toBe(false);
    expect(ui.navState()["btn-prev"]).toBe(false);
    expect(ui.get("board-column").classList.contains("flipped")).toBe(true); // game A orientation again
    expect(ui.reviewInfo()).toContain(fa("حرکت 8 از 8"));

    // Opening a saved game moves the sidebar to its move history, and the
    // tabs switch one pane at a time instead of stacking every panel.
    expect(ui.get("history-panel").hidden).toBe(false);
    expect(ui.get("analysis-panel").hidden).toBe(true);
    ui.get("side-tab-analysis").click();
    expect(ui.get("analysis-panel").hidden).toBe(false);
    expect(ui.get("history-panel").hidden).toBe(true);
    expect(ui.get("btn-analysis").getAttribute("aria-pressed")).toBe("true");
    ui.get("side-tab-history").click();
    expect(ui.get("history-panel").hidden).toBe(false);

    // Phase 2 renderers are live in the production bundle.
    expect(ui.get("status").innerHTML).toContain("نوبت");
    expect(ui.get("eval-label").innerHTML).toBe("—");
    expect((ui.get("eval-white") as any).style.height).toBe("50%");
    const renderedSquares = new Set(
      [...ui.get("board").innerHTML.matchAll(/data-square="([a-h][1-8])"/g)].map((m) => m[1]),
    );
    expect(renderedSquares.size).toBe(64);
  },
  20_000,
);
