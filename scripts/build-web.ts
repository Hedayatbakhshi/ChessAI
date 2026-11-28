const result = await Bun.build({
  entrypoints: ["web/app.ts"],
  outfile: "web/app.js",
  // A classic bundle supports older Android System WebView versions (API 26).
  format: "iife",
  target: "browser",
  minify: false,
  sourcemap: "none",
});

if (!result.success) {
  for (const message of result.logs) console.error(message);
  process.exit(1);
}

const output = result.outputs[0];
if (!output) {
  console.error("Bun.build produced no output");
  process.exit(1);
}

await Bun.write("web/app.js", await output.text());
console.log(`web/app.js built (${result.outputs.length} output)`);
