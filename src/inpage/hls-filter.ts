/**
 * Runs in the page context at document_start (before the site's player loads) and caps the
 * renditions of HLS master playlists the page fetches. The content script sends the cap.
 */
import { capMasterPlaylist, isMasterPlaylist } from "../shared/hls.ts";
import { HLS_CAP_SOURCE } from "../shared/messages.ts";
import { applyCapToPlayers, hasHlsInstances, reloadPlayers, startCapturingHlsInstances } from "./hls-instances.ts";

const marker = "__svrmHlsFilter";
const globalScope = window as unknown as Record<string, unknown>;

if (!globalScope[marker]) {
  globalScope[marker] = true;

  let capHeight: number | null = null;
  let debug = false;
  let filteredAt: number | null = null; // cap of the last playlist that actually lost renditions

  const logDebug = (...args: unknown[]) => {
    if (debug) console.debug("[svrm]", ...args);
  };

  /** Push the current cap to players that already loaded a playlist. */
  function updateRunningPlayers(): void {
    const raised = filteredAt !== null && (capHeight === null || capHeight > filteredAt);
    if (raised) {
      // Levels above the old cap were stripped from the playlist; only a reload can bring them back.
      const reloaded = reloadPlayers();
      logDebug("hls players reloaded for raised cap", { cap: capHeight, reloaded });
      if (reloaded > 0) filteredAt = null;
      return;
    }
    logDebug("hls players capped", { cap: capHeight, reached: applyCapToPlayers(capHeight) });
  }

  startCapturingHlsInstances(() => logDebug("hls player captured"));

  window.addEventListener("message", (event: MessageEvent) => {
    if (event.source !== window) return;
    const data = event.data as { source?: string; cap?: unknown; debug?: unknown } | undefined;
    if (data?.source !== HLS_CAP_SOURCE) return;
    const nextCap = typeof data.cap === "number" && data.cap > 0 ? data.cap : null;
    debug = data.debug === true;
    if (nextCap === capHeight) return;
    logDebug("hls cap set", nextCap);
    capHeight = nextCap;
    if (hasHlsInstances()) updateRunningPlayers();
  });

  const rewrite = (text: string): string => {
    if (!isMasterPlaylist(text)) return text;
    const capped = capHeight === null ? text : capMasterPlaylist(text, capHeight);
    filteredAt = capped !== text ? capHeight : null;
    logDebug("hls master playlist", { cap: capHeight, changed: capped !== text });
    return capped;
  };
  const looksLikePlaylist = (url: string, contentType: string | null) =>
    /\.m3u8(\?|#|$)/i.test(url) || /mpegurl/i.test(contentType ?? "");

  const originalFetch = window.fetch;
  window.fetch = async function (this: unknown, ...args: Parameters<typeof fetch>) {
    const response = await originalFetch.apply(this, args);
    try {
      if (capHeight === null || !looksLikePlaylist(response.url, response.headers.get("content-type"))) return response;
      const text = await response.clone().text();
      if (!isMasterPlaylist(text)) return response;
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
    capHeight !== null && xhr.readyState === 4 && looksLikePlaylist(requestUrls.get(xhr) ?? xhr.responseURL, xhr.getResponseHeader("content-type"));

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
