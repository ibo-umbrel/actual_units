import type { QualityTier } from "./tiers.ts";

export const DONATE_URL = "https://www.patreon.com/c/IBO_Umbrel";

/** Extension runtime messages (popup → content script). */
export const MSG_APPLY_NOW = "SVRM_APPLY_NOW";
export const MSG_STATUS = "SVRM_STATUS";

/** window.postMessage channel between content script and in-page bridge. */
export const BRIDGE_REQ_SOURCE = "svrm-content";
export const BRIDGE_RES_SOURCE = "svrm-bridge";

export type BridgeRequestType = "GET_STATE" | "APPLY_TIER";

export interface BridgeState {
  available: QualityTier[];
  current: QualityTier | null;
  videoId: string | null;
}

export interface PageStatus {
  mode: "youtube" | "universal" | "disabled" | "idle";
  displayTier: QualityTier | null;
  appliedTier: QualityTier | null;
  sourceHeight: number | null;
}
