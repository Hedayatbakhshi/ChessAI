/** Keyboard move navigation: left/up step back, right/down step forward. */
export type MoveKeyAction = "prev" | "next";

export function moveKeyAction(key: string): MoveKeyAction | null {
  if (key === "ArrowLeft" || key === "ArrowUp") return "prev";
  if (key === "ArrowRight" || key === "ArrowDown") return "next";
  return null;
}
