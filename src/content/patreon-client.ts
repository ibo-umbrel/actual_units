import { HLS_CAP_SOURCE } from "../shared/messages.ts";
import type { QualityTier } from "../shared/tiers.ts";

export function isPatreonPage(url = window.location): boolean {
  return /(^|\.)patreon\.com$/.test(url.hostname);
}

/** Tell the page-context HLS filter the tallest rendition the player may use (null = no limit). */
export function setHlsCap(cap: QualityTier | null, debug: boolean): void {
  window.postMessage({ source: HLS_CAP_SOURCE, cap, debug }, window.location.origin);
}
