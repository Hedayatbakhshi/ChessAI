import { findEngine } from "../src/engine/enginePath";
import { UciEngine } from "../src/engine/UciEngine";

async function installedPackageVersion(): Promise<string> {
  try {
    const proc = Bun.spawn({
      cmd: ["dpkg-query", "-W", "-f=${Version} ${Architecture}", "stockfish"],
      stdout: "pipe",
      stderr: "ignore",
    });
    const text = await new Response(proc.stdout).text();
    await proc.exited;
    return text.trim() || "unknown";
  } catch {
    return "unknown";
  }
}

console.log("=== ChessCraftix environment check ===");
console.log(`platform      : ${process.platform} / ${process.arch}`);
console.log(`bun           : ${Bun.version}`);
console.log(`home          : ${process.env.HOME ?? "(unset)"}`);
console.log(`PREFIX        : ${process.env.PREFIX ?? "(unset)"}`);
console.log(`package       : ${await installedPackageVersion()}`);

const location = findEngine();
if (!location) {
  console.error("stockfish     : NOT FOUND — analysis is unavailable.");
  console.error("Set CHESSAI_ENGINE_PATH or install: pkg install stockfish");
  process.exitCode = 1;
} else {
  console.log(`stockfish     : ${location.path}`);
  console.log(`found via     : ${location.source}`);

  const engine = new UciEngine(location.path);
  const ids: string[] = [];
  engine.subscribe((line) => {
    if (line.startsWith("id ")) ids.push(line);
  });

  try {
    await engine.request("uci", (line) => line === "uciok", 10_000, "uciok");
    await engine.request("isready", (line) => line === "readyok", 10_000, "readyok");
    console.log("uci/isready   : OK");
    console.log(`engine id     : ${ids.join(" | ") || "(not reported)"}`);
    console.log(`stderr        : ${engine.getStderr() || "(empty)"}`);
  } catch (error) {
    console.error(`uci/isready   : FAILED — ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  } finally {
    await engine.close();
  }
}
