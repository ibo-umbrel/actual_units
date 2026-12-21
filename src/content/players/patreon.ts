import { createStreamFeature } from "./stream-player.ts";
import { isPatreonPage } from "./stream-client.ts";

/**
 * Patreon's player has no quality API: the page-context HLS filter limits the renditions its
 * hls.js player may use, and a quality button drawn over the video lets the user pick one.
 */
export const patreonPlayer = createStreamFeature({
  mode: "patreon",
  // The content script runs only in Patreon's top frame; embedded players have their own feature.
  matches: () => isPatreonPage() && window === window.top,
  enabled: (settings) => settings.patreonEnabled,
});
