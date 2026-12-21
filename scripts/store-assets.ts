// Render the store listing images in docs/publication/ from their sources in docs/publication/source/.
// Usage: node scripts/store-assets.ts
// Uses an installed Chrome or Edge in headless mode (set BROWSER_PATH to pick one), so it adds no dependency.
import { execFileSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const publication = resolve(import.meta.dirname, "..", "docs", "publication");
const source = resolve(publication, "source");

const ASSETS = [
  { source: "logo.svg", output: "logo-300x300.png", width: 300, height: 300, transparent: true },
  { source: "promo-mini.html", output: "promo-mini-300x188.png", width: 300, height: 188, transparent: false },
  { source: "promo-small.html", output: "promo-small-440x280.png", width: 440, height: 280, transparent: false },
  { source: "promo-large.html", output: "promo-large-1400x560.png", width: 1400, height: 560, transparent: false },
] as const;

const BROWSER_CANDIDATES = [
  process.env.BROWSER_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/microsoft-edge",
];

const browser = BROWSER_CANDIDATES.find((path): path is string => Boolean(path && existsSync(path)));
if (!browser) {
  console.error("no Chrome or Edge found: set BROWSER_PATH to a Chromium-based browser");
  process.exit(1);
}

for (const asset of ASSETS) {
  const output = resolve(publication, asset.output);
  execFileSync(browser, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    // Always the light theme, whatever the machine uses.
    "--blink-settings=preferredColorScheme=1",
    `--default-background-color=${asset.transparent ? "00000000" : "ffffffff"}`,
    `--window-size=${asset.width},${asset.height}`,
    `--screenshot=${output}`,
    pathToFileURL(resolve(source, asset.source)).href,
  ], { stdio: "ignore" });
  console.log(`${asset.output} (${Math.round(statSync(output).size / 1024)} KB)`);
}
