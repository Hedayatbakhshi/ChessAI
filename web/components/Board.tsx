/** 64-square board plus analysis arrows. Squares keep their real chess
 * coordinates in `data-square`; the view model has already applied orientation.
 */
import type { BoardPiece, Side } from "../../src/chess/browser";
import type { ArrowGeometry } from "../arrowGeometry";
import type { BoardSquareView } from "../boardViewModel";
import { PIECE_LABELS } from "../pieceLabels";

export type BoardArrow = ArrowGeometry & {
  color: string;
  /** Stable render key, including the analysis/play/user prefix. */
  marker: string;
};

export type BoardProps = {
  squares: BoardSquareView[];
  pieceSrc: (color: Side, type: string) => string;
  arrows: BoardArrow[];
};

function squareClasses(view: BoardSquareView): string {
  const classes = ["square", view.light ? "light" : "dark"];
  if (view.grain) classes.push(view.grain);
  if (view.selected) classes.push("selected");
  if (view.target) classes.push("target");
  if (view.lastMove) classes.push("last-move");
  if (view.check) classes.push("check");
  return classes.join(" ");
}

function pieceAlt(piece: BoardPiece): string {
  return PIECE_LABELS[`${piece.color}${piece.type}`] ?? "مهره";
}

export function Board({ squares, pieceSrc, arrows }: BoardProps) {
  return (
    <>
      {squares.map((view) => (
        <div class={squareClasses(view)} data-square={view.square} key={view.square}>
          {view.piece ? (
            <img
              src={pieceSrc(view.piece.color, view.piece.type)}
              alt={pieceAlt(view.piece)}
              draggable={false}
            />
          ) : null}
          {view.coordinates.file ? (
            <span class="coord file">{view.coordinates.file}</span>
          ) : null}
          {view.coordinates.rank ? (
            <span class="coord rank">{view.coordinates.rank}</span>
          ) : null}
        </div>
      ))}
      {arrows.length > 0 ? (
        <svg class="arrows" viewBox="0 0 800 800" aria-hidden="true">
          {arrows.map((arrow) => (
            <g key={arrow.marker} opacity="0.82">
              <path
                d={arrow.path}
                fill="none"
                stroke={arrow.color}
                stroke-width="10"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <polygon points={arrow.head} fill={arrow.color} />
            </g>
          ))}
        </svg>
      ) : null}
    </>
  );
}
