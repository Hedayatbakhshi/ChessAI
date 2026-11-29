/** History panel. Click handling stays as one delegated listener on the host. */
import { T, type Lang } from "../i18n";
import type { MoveItemView, MoveRowView } from "../moveListView";
import { qualityClass, qualityLabel } from "../quality";

function MoveButton({ move, lang }: { move: MoveItemView; lang: Lang }) {
  return (
    <button class={`move ${move.current ? "current" : ""}`} data-ply={move.ply}>
      {move.marker ? (
        <span class={`move-marker ${qualityClass(move.marker)}`} title={qualityLabel(move.marker, lang)}>
          ●
        </span>
      ) : null}
      {move.san}
    </button>
  );
}

export function MoveList({ rows, lang = "fa" }: { rows: MoveRowView[]; lang?: Lang }) {
  if (rows.length === 0) {
    return <div class="empty">{T(lang, "هنوز حرکتی ثبت نشده است.", "No moves yet.")}</div>;
  }

  return (
    <>
      {rows.map((row) => (
        <div class="move-row" key={row.moveNumber}>
          <span class="move-no">{row.moveNumber}.</span>
          {row.white ? <MoveButton move={row.white} lang={lang} /> : <span></span>}
          {row.black ? <MoveButton move={row.black} lang={lang} /> : <span></span>}
        </div>
      ))}
    </>
  );
}
