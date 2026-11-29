import { afterAll, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { render as renderPreact } from "preact";

// Preact and Testing Library need a document at import time; install the
// happy-dom globals before loading them and remove them afterwards so the
// other test files keep running without a DOM.
const page = new Window({ url: "http://localhost/" });
const keys = [
  "window",
  "document",
  "navigator",
  "Node",
  "Element",
  "HTMLElement",
  "SVGElement",
  "Text",
  "Event",
  "MouseEvent",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
];
const scope = globalThis as unknown as Record<string, unknown>;
for (const key of keys) {
  const value = (page as unknown as Record<string, unknown>)[key];
  scope[key] = typeof value === "function" ? value.bind(page) : value;
}

const { cleanup, render } = await import("@testing-library/preact");
const { PlayerBar } = await import("../web/components/PlayerBar");

afterAll(() => {
  cleanup();
  page.close();
  for (const key of keys) delete scope[key];
});

test("player bar renders the black identity, clock and state", () => {
  const { container } = render(
    <PlayerBar side="b" name="سیاه" clock="05:00" state="کیش" />,
  );

  expect(container.querySelector(".avatar.black-avatar")?.textContent).toBe("♟");
  expect(container.querySelector(".avatar.white-avatar")).toBeNull();
  expect(container.querySelector("strong")?.textContent).toBe("سیاه");
  const clock = container.querySelector("[data-clock='b']");
  expect(clock?.textContent).toBe("05:00");
  expect(clock?.getAttribute("dir")).toBe("ltr");
  expect(container.querySelector(".player-state")?.textContent).toBe("کیش");
});

test("player names are text, never injected HTML", () => {
  const { container } = render(
    <PlayerBar side="w" name="<b>سفید</b>" clock="00:30" state="" />,
  );

  expect(container.querySelector("strong")?.textContent).toBe("<b>سفید</b>");
  expect(container.querySelector("strong b")).toBeNull();
  expect(container.querySelector(".avatar.white-avatar")?.textContent).toBe("♙");
});

test("renders into the existing host without touching its classes", () => {
  const host = document.createElement("div");
  host.className = "player black active";
  document.body.appendChild(host);

  renderPreact(<PlayerBar side="b" name="سیاه" clock="05:00" state="" />, host);

  expect(host.className).toBe("player black active");
  expect(host.querySelector(".avatar.black-avatar")?.textContent).toBe("♟");
  expect(host.querySelector("[data-clock='b']")?.textContent).toBe("05:00");
  host.remove();
});

test("re-rendering updates the name, clock and state in place", () => {
  const { container, rerender } = render(
    <PlayerBar side="w" name="سفید" clock="05:00" state="" />,
  );

  rerender(<PlayerBar side="w" name="بازیکن" clock="04:59" state="کیش و مات" />);

  expect(container.querySelector("strong")?.textContent).toBe("بازیکن");
  expect(container.querySelector("[data-clock='w']")?.textContent).toBe("04:59");
  expect(container.querySelector(".player-state")?.textContent).toBe("کیش و مات");
  expect(container.querySelectorAll(".player-info")).toHaveLength(1);
});
