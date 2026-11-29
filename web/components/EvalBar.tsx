/** Evaluation bar plus its numeric label. */
import type { EvalView } from "../evalView";

export function EvalBar({ percent, label }: EvalView) {
  return (
    <>
      <div class="eval-bar">
        <div class="eval-black"></div>
        <div id="eval-white" class="eval-white" style={{ height: `${percent}%` }}></div>
        <div class="eval-mid"></div>
      </div>
      <span id="eval-label" class="eval-label">
        {label}
      </span>
    </>
  );
}
