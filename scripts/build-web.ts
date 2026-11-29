// Bun bundles TypeScript but doesn't lower modern JavaScript syntax. Use
// esbuild's CLI so the whole app parses in Android 8's Chromium 61 WebView.
const child = Bun.spawn(
  [
    "node_modules/.bin/esbuild",
    "web/app.ts",
    "--bundle",
    "--outfile=web/app.js",
    "--format=iife",
    "--platform=browser",
    "--target=chrome61",
    "--jsx=automatic",
    "--jsx-import-source=preact",
    "--log-level=info",
  ],
  { stdout: "inherit", stderr: "inherit" },
);

const exitCode = await child.exited;
if (exitCode !== 0) process.exit(exitCode);
console.log("web/app.js built for Chrome 61+ (Android 8 WebView)");
