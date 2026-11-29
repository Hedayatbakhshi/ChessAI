/** History panel. Click handling stays as one delegated listener on the host. */
import type { MoveItemView, MoveRowView } from "../moveListView";
import { QUALITY_LABELS, qualityClass } from "../quality";

function MoveButton({ move }: { move: MoveItemView }) {
  return (
    <button class={`move ${move.current ? "current" : ""}`} data-ply={move.ply}>
      {move.marker ? (
        <span class={`move-marker ${qualityClass(move.marker)}`} title={QUALITY_LABELS[move.marker]}>
          ●
        </span>
      ) : null}
      {move.san}
    </button>
  );
}

export function MoveList({ rows }: { rows: MoveRowView[] }) {
  if (rows.length === 0) {
    return <div class="empty">هنوز حرکتی ثبت نشده است.</div>;
  }

  return (
    <>
      {rows.map((row) => (
        <div class="move-row" key={row.moveNumber}>
          <span class="move-no">{row.moveNumber}.</span>
          {row.white ? <MoveButton move={row.white} /> : <span></span>}
          {row.black ? <MoveButton move={row.black} /> : <span></span>}
        </div>
      ))}
    </>
  );
}
