import type { HlsTarget, PageStatus } from "../../shared/messages.ts";
import { autoDecision, hlsTarget, type QualityChoice } from "../../shared/quality.ts";
import { primaryVideo, readScreen } from "../page.ts";
import { createQualityMenu } from "../quality-menu.ts";
import { log } from "../runtime.ts";
import type { PassContext, PlayerFeature } from "./types.ts";
import { isPatreonPage, onHlsHeights, postHlsTarget } from "./patreon-client.ts";

const NO_LIMIT: HlsTarget = { cap: null, lock: null };

/** The user's pick in the quality menu. Kept for this tab until the page reloads, never synced. */
let choice: QualityChoice = "auto";
/** Every height the current video offers, as the page-context HLS filter reports it. */
let heights: readonly number[] = [];
let requestPass: () => void = () => {};
let lastTarget: HlsTarget | null = null;

const menu = createQualityMenu((next) => {
  choice = next;
  log("debug", "patreon quality chosen", next);
  requestPass(); // applies it right away
});

onHlsHeights((next) => {
  if (next.join() === heights.join()) return;
  heights = next;
  requestPass();
});

function sendTarget(target: HlsTarget, debug: boolean): void {
  postHlsTarget(target, debug);
  if (target.cap !== lastTarget?.cap || target.lock !== lastTarget?.lock) log("debug", "patreon hls target", target);
  lastTarget = target;
}

/**
 * Patreon's player has no quality API: the page-context HLS filter limits the renditions its
 * hls.js player may use, and a quality button drawn over the video lets the user pick one.
 */
export const patreonPlayer: PlayerFeature = {
  mode: "patreon",
  ownsPage: false,
  // The content script runs only in Patreon's top frame; embedded players have their own feature.
  matches: () => isPatreonPage() && window === window.top,
  enabled: (settings) => settings.patreonEnabled,

  apply(context: PassContext): PageStatus {
    const { settings } = context;
    requestPass = context.requestPass;

    const decision = autoDecision(readScreen(), [], settings);
    const target = hlsTarget(choice, settings.autoChoose ? decision.finalTier : null);
    sendTarget(target, settings.debug);

    const video = primaryVideo();
    menu.render(video && heights.length > 0 ? video : null, {
      heights,
      choice,
      autoLabel: settings.autoChoose ? "Auto Choose" : "Auto",
    });

    return {
      mode: "patreon",
      selection: choice !== "auto" ? "manual" : settings.autoChoose ? "auto" : "off",
      displayTier: decision.displayTier,
      appliedTier: target.lock ?? target.cap,
      sourceHeight: video?.videoHeight || null,
    };
  },

  release({ settings }) {
    sendTarget(NO_LIMIT, settings.debug);
    menu.render(null);
  },
};
