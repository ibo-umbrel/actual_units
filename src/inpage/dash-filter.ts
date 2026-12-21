/**
 * Runs in the page context at document_start (before the site's player loads) and limits the
 * video Representations the page's DASH player may use. The content script sends the target and
 * gets back the heights each video offers, for its quality menu.
 *
 * The manifest is limited as it arrives, so a new target applies to the next manifest the player
 * loads (the next episode, or the same one after a reload).
 */
import { isDashManifest, limitManifest, manifestHeights } from "../shared/dash.ts";
import { STREAM_LEVELS_SOURCE, STREAM_TARGET_SOURCE, type StreamTarget } from "../shared/messages.ts";
import { interceptResponses } from "./response-rewriter.ts";

const marker = "__svrmDashFilter";
const globalScope = window as unknown as Record<string, unknown>;

if (!globalScope[marker]) {
  globalScope[marker] = true;

  let target: StreamTarget = { cap: null, lock: null };
  let debug = false;
  let heights: number[] = []; // every height the last manifest offered, before limiting

  const logDebug = (...args: unknown[]) => {
    if (debug) console.debug("[svrm]", ...args);
  };

  const toHeight = (value: unknown) => (typeof value === "number" && value > 0 ? value : null);

  function postHeights(): void {
    if (heights.length > 0) window.postMessage({ source: STREAM_LEVELS_SOURCE, heights }, window.location.origin);
  }

  window.addEventListener("message", (event: MessageEvent) => {
    if (event.source !== window) return;
    const data = event.data as { source?: string; cap?: unknown; lock?: unknown; debug?: unknown } | undefined;
    if (data?.source !== STREAM_TARGET_SOURCE) return;
    const next: StreamTarget = { cap: toHeight(data.cap), lock: toHeight(data.lock) };
    debug = data.debug === true;
    postHeights(); // the content script may have been restarted and lost them
    if (next.cap === target.cap && next.lock === target.lock) return;
    logDebug("dash target set", next);
    target = next;
  });

  const rewrite = (text: string): string => {
    if (!isDashManifest(text)) return text;
    const offered = manifestHeights(text);
    if (offered.join() !== heights.join()) {
      heights = offered;
      postHeights();
    }
    const limited = limitManifest(text, target);
    logDebug("dash manifest", { target, heights: offered, changed: limited !== text });
    return limited;
  };

  const looksLikeManifest = (url: string, contentType: string | null) =>
    /\.mpd(\?|#|$)/i.test(url) || /dash\+xml/i.test(contentType ?? "");

  interceptResponses(looksLikeManifest, rewrite);
}
