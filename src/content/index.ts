import { ext } from "../shared/browser-api.ts";
import { MSG_APPLY_NOW, MSG_STATUS, type PageStatus } from "../shared/messages.ts";
import { DEFAULT_SETTINGS, loadSettings, normalizeSettings, SETTINGS_KEY, type ExtensionSettings } from "../shared/settings.ts";
import { clampTier, decideTier, usefulDisplayHeight, type ScreenInfo } from "../shared/tiers.ts";
import { debounce, isContextInvalidated, log, markDead, runtimeAlive, setDebug } from "./runtime.ts";
import { hasYoutubePlayer, isYoutubeWatchPage, youtube } from "./youtube-client.ts";

let settings: ExtensionSettings = { ...DEFAULT_SETTINGS };
let status: PageStatus = { mode: "idle", displayTier: null, appliedTier: null, sourceHeight: null };
let running: Promise<void> | null = null;
let rerunRequested = false;

function readScreen(): ScreenInfo {
  return {
    width: window.screen?.width || window.innerWidth,
    height: window.screen?.height || window.innerHeight,
    devicePixelRatio: window.devicePixelRatio || 1,
  };
}

function primaryVideo(): HTMLVideoElement | null {
  const main = document.querySelector("video.html5-main-video");
  if (main instanceof HTMLVideoElement) return main;
  const videos = Array.from(document.getElementsByTagName("video"));
  return videos.find((v) => !v.paused && !v.ended) ?? videos[0] ?? null;
}

async function applyYoutube(): Promise<void> {
  const state = await youtube.getState();
  if (!state || state.available.length === 0) return; // player not ready yet

  const bounds = { min: settings.minResolution, max: settings.maxResolution };
  const decision = decideTier(readScreen(), state.available, bounds);
  status = {
    mode: "youtube",
    displayTier: decision.displayTier,
    appliedTier: decision.finalTier,
    sourceHeight: Math.max(...state.available),
  };

  if (state.current === decision.finalTier) return; // already correct, nothing to do
  await youtube.applyTier(decision.finalTier);
  log("debug", "youtube quality applied", { ...decision, available: state.available, previous: state.current });
}

function reportUniversal(video: HTMLVideoElement): void {
  // Generic HTML5 players expose no standard quality API; report the sensible target.
  const displayTier = clampTier(usefulDisplayHeight(readScreen()), settings.minResolution, settings.maxResolution);
  status = { mode: "universal", displayTier, appliedTier: null, sourceHeight: video.videoHeight || null };
  log("debug", "universal target", status);
}

async function qualityPass(): Promise<void> {
  if (!runtimeAlive()) return;
  if (!settings.enabled) {
    status = { mode: "disabled", displayTier: null, appliedTier: null, sourceHeight: null };
    return;
  }

  if (isYoutubeWatchPage()) {
    if (settings.youtubeEnabled && hasYoutubePlayer()) await applyYoutube();
    return;
  }

  const video = settings.universalEnabled ? primaryVideo() : null;
  if (video) reportUniversal(video);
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
    if (message?.type === MSG_APPLY_NOW) {
      void runPass().then(() => sendResponse({ ok: true, status }));
      return true;
    }
    if (message?.type === MSG_STATUS) sendResponse({ ok: true, status });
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
