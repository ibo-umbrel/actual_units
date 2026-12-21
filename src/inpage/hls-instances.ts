/**
 * Finds the hls.js player instances the page creates, so a target change can reach a video that
 * is already playing (the playlist filter only affects playlists loaded afterwards).
 *
 * hls.js assigns `this._autoLevelCapping = -1` in its constructor. A temporary accessor on
 * Object.prototype sees that assignment with the new instance as `this`, records it, and turns
 * the property back into an ordinary own property so hls.js behaves exactly as before.
 */
import { levelCapIndex } from "../shared/hls.ts";
import type { StreamTarget } from "../shared/messages.ts";

interface HlsLevel {
  height?: number;
}

interface HlsInstance {
  levels?: HlsLevel[];
  autoLevelCapping: number;
  autoLevelEnabled?: boolean;
  currentLevel: number;
  nextLevel: number;
  loadLevel: number;
  nextAutoLevel?: number;
  url?: string | null;
  media?: HTMLMediaElement | null;
  config?: { startPosition?: number | undefined };
  loadSource?: (url: string) => void;
  on?: (event: string, listener: () => void) => void;
  once?: (event: string, listener: () => void) => void;
}

const CAPTURE_PROPERTY = "_autoLevelCapping";
const MANIFEST_PARSED_EVENT = "hlsManifestParsed";
const LEVEL_SWITCHED_EVENT = "hlsLevelSwitched";
const instances = new Set<WeakRef<HlsInstance>>();

/**
 * Players we put in hls.js's manual level mode: "lock" for the user's choice, "switch" to reach a
 * new cap at once. In manual mode hls.js ignores autoLevelCapping, so it must be undone.
 */
const manualLevels = new WeakMap<HlsInstance, "lock" | "switch">();

function isHlsInstance(value: object): value is HlsInstance {
  return typeof (value as HlsInstance).loadSource === "function";
}

/** Record every hls.js instance, and apply the current target to each video it loads. */
export function startCapturingHlsInstances(currentTarget: () => StreamTarget, onCaptured: () => void): void {
  Object.defineProperty(Object.prototype, CAPTURE_PROPERTY, {
    configurable: true,
    enumerable: false,
    get() {
      return undefined;
    },
    set(this: object, value: unknown) {
      Object.defineProperty(this, CAPTURE_PROPERTY, { value, writable: true, configurable: true, enumerable: true });
      if (isHlsInstance(this)) {
        const hls = this;
        instances.add(new WeakRef(hls));
        // The constructor is still running; subscribe once it has finished.
        window.setTimeout(() => hls.on?.(MANIFEST_PARSED_EVENT, () => applyTarget(hls, currentTarget(), false)));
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

/**
 * Switch to `index` soon, then give level choice back to hls.js's adaptive logic. Left alone, the
 * player would keep playing what it already buffered at the old level before switching.
 */
function switchNow(hls: HlsInstance, index: number): void {
  // nextLevel flushes the buffer ahead and switches on the next fragment, but it also turns on manual mode.
  // (currentLevel would switch faster, but stalled playback in testing with hls.js 1.7.)
  hls.nextLevel = index;
  manualLevels.set(hls, "switch");
  hls.once?.(LEVEL_SWITCHED_EVENT, () => {
    if (manualLevels.get(hls) !== "switch") return;
    manualLevels.delete(hls);
    hls.loadLevel = -1;
  });
}

/** `playing` is false when a new manifest was just parsed, so there is no buffer to replace. */
function applyTarget(hls: HlsInstance, target: StreamTarget, playing: boolean): boolean {
  const levels = hls.levels ?? [];
  if (levels.length === 0) return false; // manifest not parsed yet; the manifest-parsed listener covers it

  if (target.lock !== null) {
    const index = levelCapIndex(levels, target.lock);
    hls.autoLevelCapping = index;
    if (playing) hls.nextLevel = index;
    else hls.loadLevel = index;
    manualLevels.set(hls, "lock");
    return true;
  }

  const index = levelCapIndex(levels, target.cap);
  hls.autoLevelCapping = index;
  if (manualLevels.has(hls)) {
    manualLevels.delete(hls);
    hls.loadLevel = -1; // back to adaptive switching, which respects the new cap
  }

  const current = hls.currentLevel;
  if (!playing || current < 0) return true;
  const highest = index >= 0 ? index : levels.length - 1;
  // hls.js's own pick for the next fragment, which already respects the cap and the bandwidth.
  const adaptive = Math.min(hls.nextAutoLevel ?? highest, highest);
  // Switch when the cap is now below what is playing, or was raised and the connection allows more.
  if (current > highest || adaptive > current) switchNow(hls, adaptive);
  return true;
}

/** Apply the target to running players. Returns how many it reached. */
export function applyTargetToPlayers(target: StreamTarget): number {
  let reached = 0;
  for (const hls of liveInstances()) {
    try {
      if (applyTarget(hls, target, true)) reached++;
    } catch {
      // a player we don't understand: leave it alone
    }
  }
  return reached;
}

/**
 * Reload the master playlist from the current position, so a raised limit can bring back levels
 * the playlist filter had removed. The manifest-parsed listener then applies the target.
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
      manualLevels.delete(hls); // loading a source resets hls.js to adaptive mode
      hls.loadSource(hls.url);
      reloaded++;
    } catch {
      // ignore: the new target then applies from the next video
    }
  }
  return reloaded;
}
