import type { StreamTarget } from "./messages.ts";

/**
 * DASH manifest (MPD) limiting, done on the text so it also runs where there is no DOMParser
 * (unit tests). Only video Representations are touched; audio and subtitle sets stay as they are.
 */

const ADAPTATION_SET = /<AdaptationSet\b[^>]*>[\s\S]*?<\/AdaptationSet>/g;
const ADAPTATION_SET_OPEN = /^<AdaptationSet\b[^>]*>/;
const REPRESENTATION = /<Representation\b[^>]*?(?:\/>|>[\s\S]*?<\/Representation>)/g;
const REPRESENTATION_OPEN = /^<Representation\b[^>]*>/;

interface VideoRepresentation {
  text: string;
  height: number;
}

export function isDashManifest(text: string): boolean {
  return /<MPD[\s>]/.test(text);
}

function attribute(tag: string, name: string): string | null {
  const match = new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`).exec(tag);
  return match ? match[1]! : null;
}

function positiveHeight(tag: string): number | null {
  const height = Number(attribute(tag, "height"));
  return Number.isFinite(height) && height > 0 ? height : null;
}

function isVideoTag(tag: string): boolean {
  return attribute(tag, "contentType") === "video" || /^video\//.test(attribute(tag, "mimeType") ?? "");
}

/** The set's video Representations with a known height (taken from the set when they have none). */
function videoRepresentations(set: string): VideoRepresentation[] {
  const setTag = ADAPTATION_SET_OPEN.exec(set)?.[0] ?? "";
  const setHeight = positiveHeight(setTag);
  const representations: VideoRepresentation[] = [];
  for (const [text] of set.matchAll(REPRESENTATION)) {
    const tag = REPRESENTATION_OPEN.exec(text)?.[0] ?? text;
    const isVideo = isVideoTag(setTag) || isVideoTag(tag) || positiveHeight(tag) !== null;
    const height = positiveHeight(tag) ?? setHeight;
    if (isVideo && height !== null) representations.push({ text, height });
  }
  return representations;
}

/** Every video height the manifest offers, ascending and without duplicates. */
export function manifestHeights(text: string): number[] {
  if (!isDashManifest(text)) return [];
  const heights = new Set<number>();
  for (const [set] of text.matchAll(ADAPTATION_SET)) {
    for (const representation of videoRepresentations(set)) heights.add(representation.height);
  }
  return [...heights].sort((a, b) => a - b);
}

/** Heights the manifest keeps: those under the cap, or only the best one for a lock; never none. */
function keptHeights(heights: readonly number[], target: StreamTarget): Set<number> {
  const lowest = Math.min(...heights);
  if (target.lock !== null) {
    const fitting = heights.filter((height) => height <= target.lock!);
    return new Set([fitting.length > 0 ? Math.max(...fitting) : lowest]);
  }
  if (target.cap === null) return new Set(heights);
  const fitting = heights.filter((height) => height <= target.cap!);
  return new Set(fitting.length > 0 ? fitting : [lowest]);
}

/**
 * Remove the video Representations the target rules out, so the player can never pick them:
 * taller than `cap`, or every height but the best one at or below `lock` (the lowest when none
 * fit). A video set left with no Representation is removed whole; at least one height always
 * stays. Returns the text unchanged when it is not a manifest or nothing has to go.
 */
export function limitManifest(text: string, target: StreamTarget): string {
  if (target.cap === null && target.lock === null) return text;
  const heights = manifestHeights(text);
  if (heights.length === 0) return text;
  const kept = keptHeights(heights, target);
  return text.replace(ADAPTATION_SET, (set) => {
    const representations = videoRepresentations(set);
    const removed = representations.filter((representation) => !kept.has(representation.height));
    if (removed.length === 0) return set;
    if (removed.length === representations.length) return "";
    return removed.reduce((limited, representation) => limited.replace(representation.text, ""), set);
  });
}
