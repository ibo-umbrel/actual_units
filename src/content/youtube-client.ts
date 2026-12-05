import { ext } from "../shared/browser-api.ts";
import {
  BRIDGE_REQ_SOURCE,
  BRIDGE_RES_SOURCE,
  type BridgeRequestType,
  type BridgeState,
} from "../shared/messages.ts";
import type { QualityTier } from "../shared/tiers.ts";
import { isYoutubePlayerUrl } from "../shared/youtube-url.ts";
import { log, runtimeAlive } from "./runtime.ts";

const BRIDGE_SCRIPT_ID = "svrm-youtube-bridge";
const BRIDGE_TIMEOUT_MS = 1000;

export function isYoutubePlayerPage(url = window.location): boolean {
  return isYoutubePlayerUrl(url);
}

export function hasYoutubePlayer(): boolean {
  return document.querySelector(".html5-video-player") !== null;
}

function injectBridge(force = false): void {
  const existing = document.getElementById(BRIDGE_SCRIPT_ID);
  if (existing && !force) return;
  existing?.remove();
  if (!runtimeAlive()) return;

  const script = document.createElement("script");
  script.id = BRIDGE_SCRIPT_ID;
  script.src = ext.runtime.getURL("inpage/youtube-bridge.js");
  script.async = false;
  script.onerror = () => log("warn", "youtube bridge failed to load");
  (document.head ?? document.documentElement).appendChild(script);
}

function request<T>(type: BridgeRequestType, payload?: unknown, retry = true): Promise<T | null> {
  injectBridge();
  return new Promise((resolve) => {
    const id = crypto.randomUUID();

    const timer = window.setTimeout(() => {
      window.removeEventListener("message", onMessage);
      if (retry && runtimeAlive()) {
        // Bridge may have been removed or not loaded yet; re-inject once.
        injectBridge(true);
        void request<T>(type, payload, false).then(resolve);
      } else {
        log("warn", "bridge timeout", type);
        resolve(null);
      }
    }, BRIDGE_TIMEOUT_MS);

    function onMessage(event: MessageEvent): void {
      if (event.source !== window) return;
      const data = event.data as { source?: string; id?: string; ok?: boolean; result?: unknown } | undefined;
      if (data?.source !== BRIDGE_RES_SOURCE || data.id !== id) return;
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      resolve(data.ok ? (data.result as T) : null);
    }

    window.addEventListener("message", onMessage);
    window.postMessage({ source: BRIDGE_REQ_SOURCE, id, type, payload }, window.location.origin);
  });
}

export const youtube = {
  getState: () => request<BridgeState>("GET_STATE"),
  applyTier: (tier: QualityTier) => request<boolean>("APPLY_TIER", { tier }),
};
