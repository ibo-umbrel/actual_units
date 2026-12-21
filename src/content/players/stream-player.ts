import type { PageStatus, StreamTarget } from "../../shared/messages.ts";
import { autoDecision, streamTarget, type QualityChoice } from "../../shared/quality.ts";
import { loadQualityChoice, saveQualityChoice, type ChoiceSite } from "../../shared/quality-choices.ts";
import type { ExtensionSettings } from "../../shared/settings.ts";
import { primaryVideo, readScreen } from "../page.ts";
import { createQualityMenu } from "../quality-menu.ts";
import { log } from "../runtime.ts";
import type { PassContext, PlayerFeature } from "./types.ts";
import { onStreamHeights, postStreamTarget } from "./stream-client.ts";

const NO_LIMIT: StreamTarget = { cap: null, lock: null };

export interface StreamFeatureOptions {
  /** The player mode, which is also the key the user's pick is saved under. */
  mode: ChoiceSite;
  matches: () => boolean;
  enabled: (settings: ExtensionSettings) => boolean;
  /**
   * Called once the user's pick is saved, when the video already loaded its stream. For players
   * the page-context filter can only reach through a new manifest.
   */
  afterPickWhileLoaded?: () => void;
}

/**
 * A player with no quality API of its own: the page-context stream filter limits the renditions
 * it may use, and a quality button drawn over the video lets the user pick one. The pick is saved
 * per site in this browser, so later videos and reloads start with it.
 */
export function createStreamFeature(options: StreamFeatureOptions): PlayerFeature {
  const { mode } = options;
  let choice: QualityChoice = "auto";
  let choiceLoaded: Promise<void> | null = null;
  /** Every height the current video offers, as the page-context stream filter reports them. */
  let heights: readonly number[] = [];
  let requestPass: () => void = () => {};
  let lastTarget: StreamTarget | null = null;

  const menu = createQualityMenu((next) => {
    choice = next;
    log("debug", `${mode} quality chosen`, next);
    requestPass(); // applies it right away
    void saveQualityChoice(mode, next)
      .then(() => {
        if (heights.length > 0) options.afterPickWhileLoaded?.();
      })
      .catch((error) => log("warn", `${mode} quality pick not saved`, error));
  });

  function loadChoice(): Promise<void> {
    choiceLoaded ??= loadQualityChoice(mode)
      .then((stored) => {
        choice = stored;
        log("debug", `${mode} saved quality`, stored);
      })
      .catch((error) => log("warn", `${mode} saved quality not read`, error));
    return choiceLoaded;
  }

  function sendTarget(target: StreamTarget, debug: boolean): void {
    postStreamTarget(target, debug);
    if (target.cap !== lastTarget?.cap || target.lock !== lastTarget?.lock) log("debug", `${mode} stream target`, target);
    lastTarget = target;
  }

  let listening = false;
  function listenForHeights(): void {
    if (listening) return;
    listening = true;
    onStreamHeights((next) => {
      if (next.join() === heights.join()) return;
      heights = next;
      requestPass();
    });
  }

  return {
    mode,
    ownsPage: false,
    matches: options.matches,
    enabled: options.enabled,

    async apply(context: PassContext): Promise<PageStatus> {
      const { settings } = context;
      requestPass = context.requestPass;
      listenForHeights();
      await loadChoice();

      const decision = autoDecision(readScreen(), [], settings);
      const target = streamTarget(choice, settings.autoChoose ? decision.finalTier : null);
      sendTarget(target, settings.debug);

      const video = primaryVideo();
      menu.render(video && heights.length > 0 ? video : null, {
        heights,
        choice,
        autoLabel: settings.autoChoose ? "Auto Choose" : "Auto",
      });

      return {
        mode,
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
}
