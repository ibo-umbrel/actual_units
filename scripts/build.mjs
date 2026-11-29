// Build the extension into dist/. Usage: node scripts/build.mjs [--watch] [--dev]
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as esbuild from "esbuild";

const root = resolve(import.meta.dirname, "..");
const src = resolve(root, "src");
const dist = resolve(root, "dist");
const watch = process.argv.includes("--watch");
const dev = watch || process.argv.includes("--dev");

const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));

function copyStatic() {
  const manifest = JSON.parse(readFileSync(resolve(src, "manifest.json"), "utf8"));
  manifest.version = pkg.version; // package.json is the single source of truth
  writeFileSync(resolve(dist, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  cpSync(resolve(src, "icons"), resolve(dist, "icons"), { recursive: true });
  cpSync(resolve(src, "ui.css"), resolve(dist, "ui.css"));
  for (const page of ["popup", "options"]) {
    mkdirSync(resolve(dist, page), { recursive: true });
    cpSync(resolve(src, page, "index.html"), resolve(dist, page, "index.html"));
  }
}

const common = {
  bundle: true,
  target: "chrome110",
  minify: !dev,
  sourcemap: dev ? "inline" : false,
  legalComments: "none",
  logLevel: "warning",
};

const builds = [
  { entryPoints: { background: "src/background/index.ts" }, format: "esm" },
  { entryPoints: { content: "src/content/index.ts" }, format: "iife" },
  { entryPoints: { "inpage/youtube-bridge": "src/inpage/youtube-bridge.ts" }, format: "iife" },
  { entryPoints: { "popup/popup": "src/popup/index.ts" }, format: "iife" },
  { entryPoints: { "options/options": "src/options/index.ts" }, format: "iife" },
].map((options) => ({ ...common, ...options, absWorkingDir: root, outdir: dist }));

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
copyStatic();

if (watch) {
  for (const options of builds) await (await esbuild.context(options)).watch();
  console.log("watching for changes… (static files are copied on start)");
} else {
  await Promise.all(builds.map((options) => esbuild.build(options)));
  console.log(`built v${pkg.version} → dist/`);
}
