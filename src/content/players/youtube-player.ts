import type { PageStatus } from "../../shared/messages.ts";
import { autoDecision } from "../../shared/quality.ts";
import { readScreen } from "../page.ts";
import { log } from "../runtime.ts";
import type { PlayerFeature } from "./types.ts";
import { hasYoutubePlayer, youtube } from "./youtube-client.ts";

/** A player driven through YouTube's player API: the watch page and the embed frame both expose it. */
export function createYoutubeFeature(mode: "youtube" | "embedded", matches: () => boolean): PlayerFeature {
  let applied = false; // this frame set a quality, so it has to hand it back when Auto Choose goes off

  async function release(): Promise<void> {
    if (!applied) return;
    applied = false;
    await youtube.resetQuality();
    log("debug", `${mode} quality handed back to the player`);
  }

  return {
    mode,
    ownsPage: true,
    matches,
    enabled: (settings) => settings.youtubeEnabled,

    async apply({ settings }): Promise<PageStatus | null> {
      if (!hasYoutubePlayer()) return null;
      const state = await youtube.getState();
      if (!state || state.available.length === 0) return null; // player not ready yet

      const decision = autoDecision(readScreen(), state.available, settings);
      const status = { mode, displayTier: decision.displayTier, sourceHeight: Math.max(...state.available) };
      if (!settings.autoChoose) {
        await release();
        return { ...status, selection: "off", appliedTier: null };
      }

      applied = true;
      if (state.current !== decision.finalTier) {
        await youtube.applyTier(decision.finalTier);
        log("debug", `${mode} quality applied`, { ...decision, available: state.available, previous: state.current });
      }
      return { ...status, selection: "auto", appliedTier: decision.finalTier };
    },

    release: () => void release(),
  };
}
