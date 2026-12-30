// Bundle src/ into the single file Spicetify loads: bun build.ts (or node build.ts)
const { readFileSync, writeFileSync } = require("node:fs");

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const license = readFileSync("LICENSE", "utf8").trim();
const header = `// Wayfinder v${pkg.version} for Spicetify — ${pkg.homepage}\n// ${pkg.description}\n/*\n${license}\n*/\n`;
const core = readFileSync("src/core.js", "utf8").replace(/\nif \(typeof module[^\n]*\n?$/, "\n");
const crawler = readFileSync("src/crawler.js", "utf8").replace(/\nif \(typeof module[^\n]*\n?$/, "\n");
const crawlerAdapter = readFileSync("src/crawler-adapter.js", "utf8").replace(/\nif \(typeof module[^\n]*\n?$/, "\n");
// Inline the mark so the installed extension needs no external assets.
const logo = readFileSync("assets/wayfinder.svg", "utf8").trim();
const body = [
  core,
  crawler,
  crawlerAdapter,
  readFileSync("src/transitions.js", "utf8").split("\nif (typeof module")[0],
  readFileSync("src/filter.js", "utf8").split("\nif (typeof module")[0],
  readFileSync("src/ui.js", "utf8").replace("wayfinder-logo.svg", "data:image/svg+xml," + encodeURIComponent(logo)),
  readFileSync("src/playlist.js", "utf8"),
  readFileSync("src/extension.js", "utf8"),
  readFileSync("src/year-column.js", "utf8"),
].join("\n");

const bundle = header + body;
if (process.argv.includes("--check")) {
  if (readFileSync("wayfinder.js", "utf8") !== bundle) {
    console.error("Stale wayfinder.js. Run bun run build and review the bundle diff.");
    process.exitCode = 1;
  } else {
    console.log("wayfinder.js matches the current sources.");
  }
} else {
  writeFileSync("wayfinder.js", bundle);
  console.log(`wayfinder.js v${pkg.version}: ${Buffer.byteLength(bundle)} bytes`);
}
