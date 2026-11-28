import { findEngine } from "../src/engine/enginePath";
import { UciEngine } from "../src/engine/UciEngine";
import { collectAnalysis } from "../src/engine/uciParser";

let failures = 0;

function check(ok: boolean, label: string, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

const location = findEngine();
if (!location) {
  console.error("FAIL  Stockfish not found. Install it or set CHESSAI_ENGINE_PATH.");
  process.exit(1);
}

console.log(`Engine: ${location.path}`);
console.log(`Source: ${location.source}\n`);

const engine = new UciEngine(location.path);
const captured: string[] = [];
engine.subscribe((line) => captured.push(line));

try {
  const uciLine = await engine.request(
    "uci",
    (line) => line === "uciok",
    10_000,
    "uciok",
  );
  check(uciLine === "uciok", "uci -> uciok", uciLine);

  const readyLine = await engine.request(
    "isready",
    (line) => line === "readyok",
    10_000,
    "readyok",
  );
  check(readyLine === "readyok", "isready -> readyok", readyLine);

  engine.send("setoption name MultiPV value 3");
  engine.send("setoption name Threads value 2");
  engine.send("setoption name Hash value 64");
  const readyAfterOptions = await engine.request(
    "isready",
    (line) => line === "readyok",
    10_000,
    "readyok-after-options",
  );
  check(
    readyAfterOptions === "readyok",
    "setoption MultiPV=3, Threads=2, Hash=64 accepted",
    readyAfterOptions,
  );

  engine.send("position startpos");
  captured.length = 0;
  const bestLine = await engine.request(
    "go movetime 1500",
    (line) => line.startsWith("bestmove "),
    20_000,
    "bestmove",
  );
  check(bestLine.startsWith("bestmove "), "go movetime -> bestmove", bestLine);

  const snapshot = collectAnalysis(captured);
  check(snapshot.bestmove !== null, "bestmove parsed", String(snapshot.bestmove));
  check(
    snapshot.lines.length >= 3,
    "three distinct PV lines received",
    `got ${snapshot.lines.length}, info lines: ${snapshot.infoLineCount}`,
  );

  const indices = snapshot.lines.map((line) => line.multipv);
  check(
    [1, 2, 3].every((n) => indices.includes(n)),
    "multipv indices 1,2,3 present",
    indices.join(",") || "(none)",
  );

  const top = snapshot.lines[0];
  if (top && snapshot.bestmove) {
    check(
      top.pv[0] === snapshot.bestmove,
      "bestmove equals PV1 first move",
      `${snapshot.bestmove} vs ${top.pv[0]}`,
    );
  }

  console.log("\n--- Top 3 (real engine output) ---");
  console.log(
    JSON.stringify(
      snapshot.lines.map((line) => ({
        multipv: line.multipv,
        depth: line.depth,
        score: `${line.score.kind} ${line.score.value}`,
        pv: line.pv.slice(0, 8).join(" "),
      })),
      null,
      2,
    ),
  );
  console.log(`\nstderr: ${engine.getStderr() || "(empty)"}`);
} catch (error) {
  failures++;
  console.error(`ERROR: ${error instanceof Error ? error.message : error}`);
  if (engine.getStderr()) console.error(`stderr: ${engine.getStderr()}`);
} finally {
  await engine.close();
}

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exitCode = 1;
} else {
  console.log("\nAll engine checks passed.");
}
