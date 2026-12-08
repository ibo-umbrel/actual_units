import { ext } from "../shared/browser-api.ts";
import { MSG_APPLY_NOW, MSG_STATUS, type PageStatus } from "../shared/messages.ts";
import { DEFAULT_SETTINGS, loadSettings, normalizeSettings, SETTINGS_KEY, type ExtensionSettings } from "../shared/settings.ts";
import { PLAYER_FEATURES, type PassContext } from "./players/index.ts";
import { debounce, isContextInvalidated, log, markDead, runtimeAlive, setDebug } from "./runtime.ts";

let settings: ExtensionSettings = { ...DEFAULT_SETTINGS };
let status: PageStatus = { mode: "idle", selection: "off", displayTier: null, appliedTier: null, sourceHeight: null };
let running: Promise<void> | null = null;
let rerunRequested = false;

/** Run the first enabled player feature that matches this frame. Null keeps the previous status. */
async function runFeatures(context: PassContext): Promise<PageStatus | null> {
  for (const feature of PLAYER_FEATURES) {
    if (!feature.matches()) continue;
    if (feature.enabled(context.settings)) return feature.apply(context);
    feature.release?.(context);
    if (feature.ownsPage) return null;
  }
  return null;
}

async function qualityPass(): Promise<void> {
  if (!runtimeAlive()) return;
  const next = await runFeatures({ settings, requestPass: () => void runPass() });
  if (next) status = next;
}

/** Serialize passes: never run two at once, coalesce requests made while running. */
function runPass(): Promise<void> {
  if (running) {
    rerunRequested = true;
    return running;
  }
  running = qualityPass()
    .catch((error) => {
      if (isContextInvalidated(error)) markDead();
      else log("warn", "quality pass failed", error);
    })
    .finally(() => {
      running = null;
      if (rerunRequested) {
        rerunRequested = false;
        void runPass();
      }
    });
  return running;
}

const schedulePass = debounce(() => void runPass(), 200);

function scheduleRetries(): void {
  // YouTube's player API can hydrate after navigation events fire.
  for (const delay of [400, 1200, 3000]) window.setTimeout(schedulePass, delay);
}

function watchDevicePixelRatio(): void {
  const query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
  query.addEventListener("change", () => {
    schedulePass();
    watchDevicePixelRatio();
  }, { once: true });
}

async function boot(): Promise<void> {
  try {
    settings = await loadSettings();
  } catch (error) {
    if (isContextInvalidated(error)) return markDead();
  }
  setDebug(settings.debug);

  ext.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" || !changes[SETTINGS_KEY]) return;
    settings = normalizeSettings(changes[SETTINGS_KEY].newValue);
    setDebug(settings.debug);
    schedulePass();
  });

  ext.runtime.onMessage.addListener((message: { type?: string }, _sender, sendResponse) => {
    // Frames inside the page (e.g. a YouTube embed in a Patreon post) share the tab with the top
    // frame; they only answer when they control a player, so they never mask the page's own answer.
    const answers = () => window === window.top || status.mode !== "idle";
    if (message?.type === MSG_APPLY_NOW) {
      void runPass().then(() => {
        if (answers()) sendResponse({ ok: true, status });
      });
      return true;
    }
    if (message?.type === MSG_STATUS && answers()) sendResponse({ ok: true, status });
    return false;
  });

  for (const name of ["yt-navigate-finish", "yt-player-updated"]) {
    window.addEventListener(name, () => {
      schedulePass();
      scheduleRetries();
    });
  }
  for (const name of ["resize", "popstate"]) window.addEventListener(name, schedulePass);
  document.addEventListener("fullscreenchange", schedulePass);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") schedulePass();
  });
  for (const name of ["loadedmetadata", "playing"]) {
    document.addEventListener(name, (event) => {
      if (event.target instanceof HTMLVideoElement) schedulePass();
    }, true);
  }
  watchDevicePixelRatio();

  schedulePass();
  scheduleRetries();
}

void boot();
