const STREAM_INF = "#EXT-X-STREAM-INF";
const IFRAME_STREAM_INF = "#EXT-X-I-FRAME-STREAM-INF";

export function isMasterPlaylist(text: string): boolean {
  return text.trimStart().startsWith("#EXTM3U") && text.includes(STREAM_INF);
}

function resolutionHeight(line: string): number | null {
  const match = /RESOLUTION=\d+x(\d+)/i.exec(line);
  return match ? Number(match[1]) : null;
}

/** Every rendition height a master playlist offers, ascending and without duplicates. */
export function playlistHeights(text: string): number[] {
  if (!isMasterPlaylist(text)) return [];
  const heights = new Set<number>();
  for (const line of text.split("\n")) {
    if (!line.trim().startsWith(STREAM_INF + ":")) continue;
    const height = resolutionHeight(line);
    if (height !== null && height > 0) heights.add(height);
  }
  return [...heights].sort((a, b) => a - b);
}

interface Variant {
  start: number;
  end: number; // exclusive: the tag line plus its URI line
  height: number | null;
}

/**
 * Remove renditions taller than maxHeight from an HLS master playlist, so the player's own
 * adaptive logic can never pick them. Keeps the shortest rendition when everything is taller,
 * keeps renditions without a RESOLUTION (audio-only), and returns the text unchanged when the
 * playlist is not a master playlist or has no resolution information.
 */
export function capMasterPlaylist(text: string, maxHeight: number): string {
  if (!isMasterPlaylist(text)) return text;

  const lines = text.split("\n");
  const variants: Variant[] = [];
  const iFrameLines: number[] = [];

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!.trim();
    if (line.startsWith(STREAM_INF + ":")) {
      let end = index + 1;
      while (end < lines.length && (lines[end]!.trim() === "" || lines[end]!.trim().startsWith("#"))) end++;
      variants.push({ start: index, end: Math.min(end + 1, lines.length), height: resolutionHeight(line) });
      index = end;
    } else if (line.startsWith(IFRAME_STREAM_INF + ":")) {
      iFrameLines.push(index);
    }
  }

  const heights = variants.flatMap((variant) => (variant.height === null ? [] : [variant.height]));
  if (heights.length === 0) return text;

  const limit = Math.max(maxHeight, Math.min(...heights));
  const removed = new Set<number>();
  for (const variant of variants) {
    if (variant.height !== null && variant.height > limit) {
      for (let index = variant.start; index < variant.end; index++) removed.add(index);
    }
  }
  for (const index of iFrameLines) {
    const height = resolutionHeight(lines[index]!);
    if (height !== null && height > limit) removed.add(index);
  }

  if (removed.size === 0) return text;
  return lines.filter((_, index) => !removed.has(index)).join("\n");
}

/**
 * Index of the best level a player may use under the cap, for hls.js's `autoLevelCapping`:
 * the highest index whose height fits, the lowest-height level when none fit, -1 for no cap.
 */
export function levelCapIndex(levels: readonly { height?: number }[], maxHeight: number | null): number {
  if (maxHeight === null || levels.length === 0) return -1;
  let best = -1;
  let lowest = 0;
  levels.forEach((level, index) => {
    const height = level.height ?? 0;
    if (height > 0 && height <= maxHeight) best = index;
    if ((level.height ?? Infinity) < (levels[lowest]!.height ?? Infinity)) lowest = index;
  });
  return best >= 0 ? best : lowest;
}
