import { STREAM_LEVELS_SOURCE, STREAM_TARGET_SOURCE, type StreamTarget } from "../../shared/messages.ts";

export function isPatreonPage(url = window.location): boolean {
  return /(^|\.)patreon\.com$/.test(url.hostname);
}

/** The frame that hosts Crunchyroll's video player (the watch page itself only holds this frame). */
export function isCrunchyrollPlayerFrame(url = window.location): boolean {
  return url.hostname === "static.crunchyroll.com" && url.pathname.startsWith("/vilos-v2/");
}

/** Tell the page-context stream filter which renditions the player may use. */
export function postStreamTarget(target: StreamTarget, debug: boolean): void {
  window.postMessage({ source: STREAM_TARGET_SOURCE, ...target, debug }, window.location.origin);
}

/** Listen for the heights the page's video offers, as the page-context stream filter reports them. */
export function onStreamHeights(listener: (heights: number[]) => void): void {
  window.addEventListener("message", (event: MessageEvent) => {
    if (event.source !== window) return;
    const data = event.data as { source?: string; heights?: unknown } | undefined;
    if (data?.source !== STREAM_LEVELS_SOURCE || !Array.isArray(data.heights)) return;
    listener(data.heights.filter((height): height is number => typeof height === "number" && height > 0));
  });
}
