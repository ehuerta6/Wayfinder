import { readFileSync, writeFileSync } from "node:fs";
import { buildSync } from "esbuild";
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const license = readFileSync("LICENSE", "utf8").trim();
const logo = readFileSync("assets/wayfinder.svg", "utf8").trim();
const logoDataUri = "data:image/svg+xml," + encodeURIComponent(logo);
const banner = `// Wayfinder v${pkg.version} for Spicetify — ${pkg.homepage}
// ${pkg.description}
/*
${license}
*/`;
const result = buildSync({
  entryPoints: ["src/index.js"],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["es2022"],
  write: false,
  legalComments: "none",
  banner: { js: banner }
});
const bundle = result.outputFiles[0].text.replace("wayfinder-logo.svg", logoDataUri);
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
