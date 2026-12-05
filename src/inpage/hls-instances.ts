/**
 * Finds the hls.js player instances the page creates, so a cap change can reach a video that
 * is already playing (the playlist filter only affects playlists loaded afterwards).
 *
 * hls.js assigns `this._autoLevelCapping = -1` in its constructor. A temporary accessor on
 * Object.prototype sees that assignment with the new instance as `this`, records it, and turns
 * the property back into an ordinary own property so hls.js behaves exactly as before.
 */
import { levelCapIndex } from "../shared/hls.ts";

interface HlsLevel {
  height?: number;
}

interface HlsInstance {
  levels?: HlsLevel[];
  autoLevelCapping: number;
  autoLevelEnabled?: boolean;
  currentLevel: number;
  nextLevel: number;
  url?: string | null;
  media?: HTMLMediaElement | null;
  config?: { startPosition?: number | undefined };
  loadSource?: (url: string) => void;
  once?: (event: string, listener: () => void) => void;
}

const CAPTURE_PROPERTY = "_autoLevelCapping";
const MANIFEST_PARSED_EVENT = "hlsManifestParsed";
const instances = new Set<WeakRef<HlsInstance>>();

function isHlsInstance(value: object): value is HlsInstance {
  return typeof (value as HlsInstance).loadSource === "function";
}

export function startCapturingHlsInstances(onCaptured: () => void): void {
  Object.defineProperty(Object.prototype, CAPTURE_PROPERTY, {
    configurable: true,
    enumerable: false,
    get() {
      return undefined;
    },
    set(this: object, value: unknown) {
      Object.defineProperty(this, CAPTURE_PROPERTY, { value, writable: true, configurable: true, enumerable: true });
      if (isHlsInstance(this)) {
        instances.add(new WeakRef(this));
        onCaptured();
      }
    },
  });
}

function liveInstances(): HlsInstance[] {
  const alive: HlsInstance[] = [];
  for (const ref of instances) {
    const instance = ref.deref();
    if (instance) alive.push(instance);
    else instances.delete(ref);
  }
  return alive;
}

export function hasHlsInstances(): boolean {
  return liveInstances().length > 0;
}

/** Cap (or uncap, with null) the levels a running player may use. Returns how many it reached. */
export function applyCapToPlayers(cap: number | null): number {
  let reached = 0;
  for (const hls of liveInstances()) {
    try {
      const levels = hls.levels ?? [];
      if (levels.length === 0) continue; // manifest not parsed yet; the playlist filter covers it
      const index = levelCapIndex(levels, cap);
      hls.autoLevelCapping = index;
      if (index >= 0 && hls.currentLevel > index) hls.nextLevel = index; // drop to a fitting level on the next fragment
      reached++;
    } catch {
      // a player we don't understand: leave it alone
    }
  }
  return reached;
}

/**
 * Reload the master playlist from the current position, so a raised cap can bring back levels
 * the playlist filter had removed.
 */
export function reloadPlayers(): number {
  let reloaded = 0;
  for (const hls of liveInstances()) {
    try {
      if (!hls.url || !hls.loadSource) continue;
      const config = hls.config;
      const previousStart = config?.startPosition;
      if (config) config.startPosition = hls.media?.currentTime ?? 0;
      hls.once?.(MANIFEST_PARSED_EVENT, () => {
        if (config) config.startPosition = previousStart;
      });
      hls.loadSource(hls.url);
      reloaded++;
    } catch {
      // ignore: the new cap then applies from the next video
    }
  }
  return reloaded;
}
