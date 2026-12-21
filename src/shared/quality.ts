import type { StreamTarget } from "./messages.ts";
import type { ExtensionSettings } from "./settings.ts";
import { decideTier, type Decision, type QualityTier, type ScreenInfo } from "./tiers.ts";

/** "auto" for Auto Choose, or a height the user picked from the video's qualities. */
export type QualityChoice = "auto" | number;

/** The quality Auto Choose picks for this screen, inside the user's min/max limits. */
export function autoDecision(
  screen: ScreenInfo,
  available: readonly QualityTier[],
  settings: Pick<ExtensionSettings, "minResolution" | "maxResolution">
): Decision {
  return decideTier(screen, available, { min: settings.minResolution, max: settings.maxResolution });
}

/**
 * The HLS target for a choice. A manual choice locks that height and ignores the automatic cap,
 * so automatic selection never overrides it. autoCap is null when Auto Choose is off.
 */
export function streamTarget(choice: QualityChoice, autoCap: number | null): StreamTarget {
  return choice === "auto" ? { cap: autoCap, lock: null } : { cap: null, lock: choice };
}
