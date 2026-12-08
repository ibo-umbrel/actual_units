import { isYoutubeEmbedUrl } from "../../shared/youtube-url.ts";
import { createYoutubeFeature } from "./youtube-player.ts";

/**
 * YouTube players embedded in other sites (Patreon posts, blogs). The content script runs inside
 * the youtube.com/embed/ frame itself, so it works the same whatever page holds the frame.
 */
export const embeddedPlayer = createYoutubeFeature("embedded", () => isYoutubeEmbedUrl(window.location));
