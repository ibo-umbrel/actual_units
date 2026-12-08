import { HLS_CAP_SOURCE, HLS_LEVELS_SOURCE, type HlsTarget } from "../../shared/messages.ts";

export function isPatreonPage(url = window.location): boolean {
  return /(^|\.)patreon\.com$/.test(url.hostname);
}

/** Tell the page-context HLS filter which renditions the player may use. */
export function postHlsTarget(target: HlsTarget, debug: boolean): void {
  window.postMessage({ source: HLS_CAP_SOURCE, ...target, debug }, window.location.origin);
}

/** Listen for the heights the page's video offers, as the page-context HLS filter reports them. */
export function onHlsHeights(listener: (heights: number[]) => void): void {
  window.addEventListener("message", (event: MessageEvent) => {
    if (event.source !== window) return;
    const data = event.data as { source?: string; heights?: unknown } | undefined;
    if (data?.source !== HLS_LEVELS_SOURCE || !Array.isArray(data.heights)) return;
    listener(data.heights.filter((height): height is number => typeof height === "number" && height > 0));
  });
}
