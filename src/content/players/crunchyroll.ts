import { ext } from "../../shared/browser-api.ts";
import { MSG_RELOAD_TAB } from "../../shared/messages.ts";
import { log } from "../runtime.ts";
import { createStreamFeature } from "./stream-player.ts";
import { isCrunchyrollPlayerFrame } from "./stream-client.ts";

/**
 * Crunchyroll's player runs in its own frame and plays a DASH manifest. The page-context DASH
 * filter limits the manifest's video Representations, and a quality button drawn over the video
 * lets the user pick one. A loaded manifest is not fetched again, so a pick made while an episode
 * plays reloads the tab to apply it (the pick is saved first).
 */
export const crunchyrollPlayer = createStreamFeature({
  mode: "crunchyroll",
  matches: () => isCrunchyrollPlayerFrame(),
  enabled: (settings) => settings.crunchyrollEnabled,
  afterPickWhileLoaded: () => {
    log("debug", "crunchyroll tab reloaded to apply the pick");
    void ext.runtime.sendMessage({ type: MSG_RELOAD_TAB }).catch((error) => log("warn", "tab reload failed", error));
  },
});
