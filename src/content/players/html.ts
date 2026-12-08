import { autoDecision } from "../../shared/quality.ts";
import { primaryVideo, readScreen } from "../page.ts";
import { log } from "../runtime.ts";
import type { PlayerFeature } from "./types.ts";

/** Any other HTML5 video. These players expose no standard quality API, so it only reports a target. */
export const htmlPlayer: PlayerFeature = {
  mode: "html",
  ownsPage: false,
  matches: () => primaryVideo() !== null,
  enabled: (settings) => settings.universalEnabled,

  apply({ settings }) {
    const video = primaryVideo();
    if (!video) return null;
    const { displayTier } = autoDecision(readScreen(), [], settings);
    const status = { mode: "html", selection: "off", displayTier, appliedTier: null, sourceHeight: video.videoHeight || null } as const;
    log("debug", "html target", status);
    return status;
  },
};
