// Build the extension into dist/<browser>/.
// Usage: node scripts/build.ts [--target chrome|firefox] [--watch] [--dev]
// Without --target, every browser is built (watch mode defaults to chrome).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as esbuild from "esbuild";
import { ESBUILD_TARGET, TARGETS, isBrowserTarget, manifestFor, type BrowserTarget } from "./targets.ts";

const root = resolve(import.meta.dirname, "..");
const src = resolve(root, "src");
const watch = process.argv.includes("--watch");
const dev = watch || process.argv.includes("--dev");

const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")) as { version: string };

function selectedTargets(): readonly BrowserTarget[] {
  const index = process.argv.indexOf("--target");
  if (index === -1) return watch ? ["chrome"] : TARGETS;
  const value = process.argv[index + 1] ?? "";
  if (!isBrowserTarget(value)) {
    console.error(`unknown --target "${value}" (expected one of: ${TARGETS.join(", ")})`);
    process.exit(1);
  }
  return [value];
}

function copyStatic(target: BrowserTarget, dist: string): void {
  const base = JSON.parse(readFileSync(resolve(src, "manifest.json"), "utf8")) as Record<string, unknown>;
  // package.json is the single source of truth for the version
  const manifest = manifestFor(target, base, pkg.version);
  writeFileSync(resolve(dist, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  cpSync(resolve(src, "icons"), resolve(dist, "icons"), { recursive: true });
  for (const page of ["popup", "options"]) {
    mkdirSync(resolve(dist, page), { recursive: true });
    cpSync(resolve(src, page, "index.html"), resolve(dist, page, "index.html"));
  }
}

function buildOptions(target: BrowserTarget, dist: string): esbuild.BuildOptions[] {
  const common: esbuild.BuildOptions = {
    bundle: true,
    target: ESBUILD_TARGET[target],
    minify: !dev,
    sourcemap: dev ? "inline" : false,
    legalComments: "none",
    logLevel: "warning",
    absWorkingDir: root,
    outdir: dist,
  };
  const entries: esbuild.BuildOptions[] = [
    { entryPoints: { background: "src/background/index.ts" }, format: "esm" },
    // The quality menu inlines the design tokens into its shadow root as text.
    { entryPoints: { content: "src/content/index.ts" }, format: "iife", loader: { ".css": "text" } },
    { entryPoints: { "inpage/youtube-bridge": "src/inpage/youtube-bridge.ts" }, format: "iife" },
    { entryPoints: { "inpage/hls-filter": "src/inpage/hls-filter.ts" }, format: "iife" },
    { entryPoints: { "inpage/dash-filter": "src/inpage/dash-filter.ts" }, format: "iife" },
    { entryPoints: { "popup/popup": "src/popup/index.ts" }, format: "iife" },
    { entryPoints: { "options/options": "src/options/index.ts" }, format: "iife" },
    // Shared page styles, with styles/tokens.css bundled in through @import.
    { entryPoints: { ui: "src/ui.css" } },
  ];
  return entries.map((options) => ({ ...common, ...options }));
}

const targets = selectedTargets();
rmSync(resolve(root, "dist"), { recursive: true, force: true });

for (const target of targets) {
  const dist = resolve(root, "dist", target);
  mkdirSync(dist, { recursive: true });
  copyStatic(target, dist);

  if (watch) {
    for (const options of buildOptions(target, dist)) await (await esbuild.context(options)).watch();
    console.log(`watching ${target} for changes… (static files are copied on start)`);
  } else {
    await Promise.all(buildOptions(target, dist).map((options) => esbuild.build(options)));
    console.log(`built v${pkg.version} → dist/${target}/`);
  }
}
