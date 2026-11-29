import { Window } from "happy-dom";

const KEYS = [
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
] as const;

const scope = globalThis as unknown as Record<string, unknown>;

/** Install happy-dom globals before importing Testing Library or Preact. */
export function installDom(): Window {
  const page = new Window({ url: "http://localhost/" });
  for (const key of KEYS) {
    const value = (page as unknown as Record<string, unknown>)[key];
    scope[key] = typeof value === "function" ? value.bind(page) : value;
  }
  return page;
}

/** Remove the globals so the file-only tests keep running without a DOM. */
export function removeDom(page: Window): void {
  page.close();
  for (const key of KEYS) delete scope[key];
}
