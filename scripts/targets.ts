// Per-browser build targets. src/manifest.json is the Chromium manifest; Firefox gets a transformed copy.

export type BrowserTarget = "chrome" | "firefox";

export const TARGETS: readonly BrowserTarget[] = ["chrome", "firefox"];

/** esbuild language target per browser. */
export const ESBUILD_TARGET: Record<BrowserTarget, string> = {
  chrome: "chrome110",
  firefox: "firefox140",
};

/** Stable add-on ID for addons.mozilla.org. Never change it after the first AMO upload. */
export const GECKO_ID = "actual-units@ibo-umbrel";

/** 140 is the first ESR with `data_collection_permissions`, which AMO requires for new add-ons. */
export const GECKO_MIN_VERSION = "140.0";

type Manifest = Record<string, unknown>;

export function isBrowserTarget(value: string): value is BrowserTarget {
  return (TARGETS as readonly string[]).includes(value);
}

export function manifestFor(target: BrowserTarget, base: Manifest, version: string): Manifest {
  const manifest: Manifest = { ...base, version };
  if (target === "chrome") return manifest;

  // Firefox MV3 has no background service worker: run the same module as an event page.
  manifest.background = { scripts: ["background.js"], type: "module" };

  // Firefox supports options_ui, not options_page.
  const optionsPage = manifest.options_page;
  delete manifest.options_page;
  if (typeof optionsPage === "string") manifest.options_ui = { page: optionsPage, open_in_tab: true };

  manifest.browser_specific_settings = {
    gecko: {
      id: GECKO_ID,
      strict_min_version: GECKO_MIN_VERSION,
      data_collection_permissions: { required: ["none"] },
    },
  };
  return manifest;
}
