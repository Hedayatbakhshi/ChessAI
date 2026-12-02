/**
 * 64-square board plus analysis arrows. Squares keep their real chess
 * coordinates in `data-square`; the view model has already applied orientation.
 */
import type { BoardPiece, Side } from "../../src/chess/browser";
import type { BoardSquareView } from "../boardViewModel";
import { PIECE_LABELS } from "../pieceLabels";

export type BoardArrow = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  /** Unique SVG marker id, including the analysis/play prefix. */
  marker: string;
  /** Bend point for a knight's L-shaped arrow. */
  via?: { x: number; y: number };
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
          <defs>
            {arrows.map((arrow) => (
              <marker
                id={arrow.marker}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="4.4"
                markerHeight="4.4"
                orient="auto-start-reverse"
                key={arrow.marker}
              >
                <path d="M0 1 L10 5 L0 9 z" fill={arrow.color} opacity="0.95" />
              </marker>
            ))}
          </defs>
          {arrows.map((arrow) =>
            arrow.via ? (
              <path
                d={`M${arrow.x1} ${arrow.y1} L${arrow.via.x} ${arrow.via.y} L${arrow.x2} ${arrow.y2}`}
                fill="none"
                stroke={arrow.color}
                stroke-width="8"
                stroke-linecap="round"
                stroke-linejoin="round"
                opacity="0.9"
                marker-end={`url(#${arrow.marker})`}
                key={arrow.marker}
              />
            ) : (
              <line
                x1={arrow.x1}
                y1={arrow.y1}
                x2={arrow.x2}
                y2={arrow.y2}
                stroke={arrow.color}
                stroke-width="8"
                stroke-linecap="round"
                opacity="0.9"
                marker-end={`url(#${arrow.marker})`}
                key={arrow.marker}
              />
            ),
          )}
        </svg>
      ) : null}
    </>
  );
}
