import { ext } from "../shared/browser-api.ts";

let alive = true;
let debug = false;

export function setDebug(value: boolean): void {
  debug = value;
}

/** False once the extension was reloaded/updated under an open tab. */
export function runtimeAlive(): boolean {
  if (!alive) return false;
  try {
    alive = Boolean(ext.runtime?.id);
  } catch {
    alive = false;
  }
  return alive;
}

export function isContextInvalidated(error: unknown): boolean {
  return String(error).includes("Extension context invalidated");
}

export function markDead(): void {
  alive = false;
}

export function log(level: "debug" | "warn", ...args: unknown[]): void {
  if (level === "warn") console.warn("[svrm]", ...args);
  else if (debug) console.debug("[svrm]", ...args);
}

export function debounce(fn: () => void, waitMs: number): () => void {
  let timer: number | undefined;
  return () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(fn, waitMs);
  };
}
