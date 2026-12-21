import { crunchyrollPlayer } from "./crunchyroll.ts";
import { embeddedPlayer } from "./embedded.ts";
import { htmlPlayer } from "./html.ts";
import { patreonPlayer } from "./patreon.ts";
import type { PlayerFeature } from "./types.ts";
import { youtubePlayer } from "./youtube.ts";

export type { PassContext, PlayerFeature } from "./types.ts";

/** In priority order: the generic HTML player comes last, for pages no dedicated feature handles. */
export const PLAYER_FEATURES: readonly PlayerFeature[] = [patreonPlayer, crunchyrollPlayer, youtubePlayer, embeddedPlayer, htmlPlayer];
