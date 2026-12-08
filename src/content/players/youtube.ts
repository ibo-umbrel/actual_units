import { isYoutubeWatchUrl } from "../../shared/youtube-url.ts";
import { createYoutubeFeature } from "./youtube-player.ts";

/** YouTube's own watch page. */
export const youtubePlayer = createYoutubeFeature("youtube", () => isYoutubeWatchUrl(window.location));
