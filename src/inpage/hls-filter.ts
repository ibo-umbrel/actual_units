/**
 * Runs in the page context at document_start (before the site's player loads) and limits the
 * renditions the page's HLS player may use. The content script sends the target and gets back
 * the heights each video offers, for its quality menu.
 *
 * hls.js players are controlled directly (see hls-instances.ts), which takes effect at once in both
 * directions. For any other player, renditions above the limit are removed from the master playlist
 * instead; raising the limit then needs a playlist reload.
 */
import { capMasterPlaylist, isMasterPlaylist, playlistHeights } from "../shared/hls.ts";
import { HLS_CAP_SOURCE, HLS_LEVELS_SOURCE, type HlsTarget } from "../shared/messages.ts";
import { applyTargetToPlayers, hasHlsInstances, reloadPlayers, startCapturingHlsInstances } from "./hls-instances.ts";

const marker = "__svrmHlsFilter";
const globalScope = window as unknown as Record<string, unknown>;

if (!globalScope[marker]) {
  globalScope[marker] = true;

  let target: HlsTarget = { cap: null, lock: null };
  let debug = false;
  let filteredAt: number | null = null; // limit of the last playlist that actually lost renditions
  let heights: number[] = []; // every height the last master playlist offered, before filtering

  const logDebug = (...args: unknown[]) => {
    if (debug) console.debug("[svrm]", ...args);
  };

  /** Renditions taller than this are removed from playlists (null = keep all). */
  const playlistLimit = () => target.lock ?? target.cap;

  const toHeight = (value: unknown) => (typeof value === "number" && value > 0 ? value : null);

  function postHeights(): void {
    if (heights.length > 0) window.postMessage({ source: HLS_LEVELS_SOURCE, heights }, window.location.origin);
  }

  /** Push the current target to players that already loaded a playlist. */
  function updateRunningPlayers(): void {
    const limit = playlistLimit();
    const raised = filteredAt !== null && (limit === null || limit > filteredAt);
    if (raised) {
      // Levels above the old limit were stripped from the playlist; only a reload can bring them back.
      const reloaded = reloadPlayers();
      logDebug("hls players reloaded for raised limit", { target, reloaded });
      if (reloaded > 0) filteredAt = null;
      return;
    }
    logDebug("hls players updated", { target, reached: applyTargetToPlayers(target) });
  }

  startCapturingHlsInstances(() => target, () => logDebug("hls player captured"));

  window.addEventListener("message", (event: MessageEvent) => {
    if (event.source !== window) return;
    const data = event.data as { source?: string; cap?: unknown; lock?: unknown; debug?: unknown } | undefined;
    if (data?.source !== HLS_CAP_SOURCE) return;
    const next: HlsTarget = { cap: toHeight(data.cap), lock: toHeight(data.lock) };
    debug = data.debug === true;
    postHeights(); // the content script may have been restarted and lost them
    if (next.cap === target.cap && next.lock === target.lock) return;
    logDebug("hls target set", next);
    target = next;
    if (hasHlsInstances()) updateRunningPlayers();
  });

  const rewrite = (text: string): string => {
    if (!isMasterPlaylist(text)) return text;
    const offered = playlistHeights(text);
    if (offered.join() !== heights.join()) {
      heights = offered;
      postHeights();
    }
    // A captured hls.js player is limited through its API, so it keeps every rendition: a higher
    // limit or a manual pick then needs no reload, which would blank the video for seconds.
    const limit = hasHlsInstances() ? null : playlistLimit();
    const capped = limit === null ? text : capMasterPlaylist(text, limit);
    filteredAt = capped !== text ? limit : null;
    logDebug("hls master playlist", { limit, changed: capped !== text });
    return capped;
  };
  const looksLikePlaylist = (url: string, contentType: string | null) =>
    /\.m3u8(\?|#|$)/i.test(url) || /mpegurl/i.test(contentType ?? "");

  const originalFetch = window.fetch;
  window.fetch = async function (this: unknown, ...args: Parameters<typeof fetch>) {
    const response = await originalFetch.apply(this, args);
    try {
      if (!looksLikePlaylist(response.url, response.headers.get("content-type"))) return response;
      const text = await response.clone().text();
      const capped = rewrite(text);
      if (capped === text) return response;
      return new Response(capped, { status: response.status, statusText: response.statusText, headers: response.headers });
    } catch {
      return response;
    }
  };

  const xhrPrototype = XMLHttpRequest.prototype;
  const originalOpen = xhrPrototype.open;
  const requestUrls = new WeakMap<XMLHttpRequest, string>();
  xhrPrototype.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]) {
    requestUrls.set(this, String(url));
    return (originalOpen as (...args: unknown[]) => void).call(this, method, url, ...rest);
  } as typeof xhrPrototype.open;

  const isPlaylistRequest = (xhr: XMLHttpRequest) =>
    xhr.readyState === 4 && looksLikePlaylist(requestUrls.get(xhr) ?? xhr.responseURL, xhr.getResponseHeader("content-type"));

  const textDescriptor = Object.getOwnPropertyDescriptor(xhrPrototype, "responseText");
  const responseDescriptor = Object.getOwnPropertyDescriptor(xhrPrototype, "response");

  if (textDescriptor?.get) {
    const read = textDescriptor.get;
    Object.defineProperty(xhrPrototype, "responseText", {
      ...textDescriptor,
      get(this: XMLHttpRequest) {
        const text = read.call(this) as string;
        return isPlaylistRequest(this) ? rewrite(text) : text;
      },
    });
  }

  if (responseDescriptor?.get) {
    const read = responseDescriptor.get;
    Object.defineProperty(xhrPrototype, "response", {
      ...responseDescriptor,
      get(this: XMLHttpRequest) {
        const value = read.call(this) as unknown;
        if (!isPlaylistRequest(this)) return value;
        if (typeof value === "string") return rewrite(value);
        if (value instanceof ArrayBuffer) {
          const text = new TextDecoder().decode(value);
          const capped = rewrite(text);
          return capped === text ? value : new TextEncoder().encode(capped).buffer;
        }
        return value;
      },
    });
  }
}
