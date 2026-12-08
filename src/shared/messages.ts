import type { QualityTier } from "./tiers.ts";

export const DONATE_URL = "https://ibo-umbrel.github.io/support/";

/** Extension runtime messages (popup → content script). */
export const MSG_APPLY_NOW = "SVRM_APPLY_NOW";
export const MSG_STATUS = "SVRM_STATUS";

/** window.postMessage channel between content script and in-page bridge. */
export const BRIDGE_REQ_SOURCE = "svrm-content";
export const BRIDGE_RES_SOURCE = "svrm-bridge";

/** window.postMessage channel from the content script to the page-context HLS filter. */
export const HLS_CAP_SOURCE = "svrm-hls-cap";
/** window.postMessage channel from the page-context HLS filter back to the content script. */
export const HLS_LEVELS_SOURCE = "svrm-hls-levels";

export type BridgeRequestType = "GET_STATE" | "APPLY_TIER" | "RESET_QUALITY";

export interface BridgeState {
  available: QualityTier[];
  current: QualityTier | null;
  videoId: string | null;
}

/**
 * What the page-context HLS filter should do with the page's streams: `lock` is a height the user
 * picked and wins over `cap`, the tallest height automatic selection may use. Null means no limit.
 */
export interface HlsTarget {
  cap: number | null;
  lock: number | null;
}

/** The player types the content script handles. */
export type PlayerMode = "youtube" | "embedded" | "patreon" | "html";

export interface PageStatus {
  mode: PlayerMode | "idle";
  /** How appliedTier was chosen: Auto Choose, the user's pick in the player, or not at all. */
  selection: "auto" | "manual" | "off";
  displayTier: QualityTier | null;
  /** Height the player was set to or capped at. */
  appliedTier: number | null;
  sourceHeight: number | null;
}
