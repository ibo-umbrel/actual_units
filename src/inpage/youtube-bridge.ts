/**
 * Runs in the YouTube page context (not the isolated content-script world) so it
 * can call the player's quality API. Talks to the content script via postMessage.
 */
import { BRIDGE_REQ_SOURCE, BRIDGE_RES_SOURCE, type BridgeState } from "../shared/messages.ts";
import { isQualityTier, TIER_BY_YOUTUBE_LABEL, YOUTUBE_LABEL_BY_TIER, type QualityTier } from "../shared/tiers.ts";

interface YoutubePlayer extends HTMLElement {
  getAvailableQualityLevels?: () => string[];
  getPlaybackQuality?: () => string;
  setPlaybackQualityRange?: (min: string, max?: string) => void;
  setPlaybackQuality?: (quality: string) => void;
  getVideoData?: () => { video_id?: string } | undefined;
}

const marker = "__svrmYoutubeBridge";
const globalScope = window as unknown as Record<string, unknown>;

if (!globalScope[marker]) {
  globalScope[marker] = true;

  const getPlayer = () =>
    (document.getElementById("movie_player") ?? document.querySelector(".html5-video-player")) as YoutubePlayer | null;

  const toTier = (label: string | undefined) => (label ? TIER_BY_YOUTUBE_LABEL.get(label) ?? null : null);

  function getState(): BridgeState {
    const player = getPlayer();
    const available = (player?.getAvailableQualityLevels?.() ?? [])
      .map(toTier)
      .filter((tier): tier is QualityTier => tier !== null)
      .sort((a, b) => a - b);
    return {
      available,
      current: toTier(player?.getPlaybackQuality?.()),
      videoId: player?.getVideoData?.()?.video_id ?? null,
    };
  }

  function applyTier(tier: unknown): boolean {
    const player = getPlayer();
    if (!player || !isQualityTier(tier)) return false;
    const label = YOUTUBE_LABEL_BY_TIER[tier];
    player.setPlaybackQualityRange?.(label, label);
    player.setPlaybackQuality?.(label);
    return true;
  }

  function resetQuality(): boolean {
    const player = getPlayer();
    if (!player) return false;
    player.setPlaybackQualityRange?.("auto", "auto");
    player.setPlaybackQuality?.("auto");
    return true;
  }

  window.addEventListener("message", (event: MessageEvent) => {
    if (event.source !== window) return;
    const data = event.data as { source?: string; id?: unknown; type?: string; payload?: { tier?: unknown } };
    if (data?.source !== BRIDGE_REQ_SOURCE || typeof data.id !== "string") return;

    let ok = true;
    let result: unknown = null;
    try {
      if (data.type === "GET_STATE") result = getState();
      else if (data.type === "APPLY_TIER") result = applyTier(data.payload?.tier);
      else if (data.type === "RESET_QUALITY") result = resetQuality();
      else ok = false;
    } catch {
      ok = false;
    }
    window.postMessage({ source: BRIDGE_RES_SOURCE, id: data.id, ok, result }, window.location.origin);
  });
}
