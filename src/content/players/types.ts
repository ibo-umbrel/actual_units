import type { PageStatus, PlayerMode } from "../../shared/messages.ts";
import type { ExtensionSettings } from "../../shared/settings.ts";

export interface PassContext {
  settings: ExtensionSettings;
  /** Run another quality pass soon, e.g. after the user picked a quality in the player. */
  requestPass: () => void;
}

/**
 * One kind of video player. Each quality pass runs the first enabled feature that matches the
 * frame. Adding a player type means writing one of these and listing it in PLAYER_FEATURES.
 */
export interface PlayerFeature {
  readonly mode: PlayerMode;
  /** True when this frame hosts this kind of player. Settings are not considered here. */
  matches(): boolean;
  /** The user's toggle for this player type. */
  enabled(settings: ExtensionSettings): boolean;
  /** When disabled, no later feature takes over the page (it is the site's quality control). */
  readonly ownsPage: boolean;
  /** One quality pass. Returns null while the player is not ready. */
  apply(context: PassContext): PageStatus | null | Promise<PageStatus | null>;
  /** Hand quality back to the player when the feature is turned off. Called on every pass while off. */
  release?(context: PassContext): void;
}
