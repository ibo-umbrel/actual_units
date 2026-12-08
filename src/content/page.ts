import type { ScreenInfo } from "../shared/tiers.ts";

export function readScreen(): ScreenInfo {
  return {
    width: window.screen?.width || window.innerWidth,
    height: window.screen?.height || window.innerHeight,
    devicePixelRatio: window.devicePixelRatio || 1,
  };
}

/** The page's main video: YouTube's player video, else the one playing, else the first. */
export function primaryVideo(): HTMLVideoElement | null {
  const main = document.querySelector("video.html5-main-video");
  if (main instanceof HTMLVideoElement) return main;
  const videos = Array.from(document.getElementsByTagName("video"));
  return videos.find((v) => !v.paused && !v.ended) ?? videos[0] ?? null;
}
