/** Vertical resolution tiers, ascending. */
export const QUALITY_TIERS = [144, 240, 360, 480, 720, 1080, 1440, 2160, 4320] as const;

export type QualityTier = (typeof QUALITY_TIERS)[number];

/** YouTube player quality labels ↔ tiers. */
export const YOUTUBE_LABEL_BY_TIER: Readonly<Record<QualityTier, string>> = {
  144: "tiny",
  240: "small",
  360: "medium",
  480: "large",
  720: "hd720",
  1080: "hd1080",
  1440: "hd1440",
  2160: "hd2160",
  4320: "highres",
};

export const TIER_BY_YOUTUBE_LABEL: ReadonlyMap<string, QualityTier> = new Map(
  QUALITY_TIERS.map((tier) => [YOUTUBE_LABEL_BY_TIER[tier], tier])
);

export function isQualityTier(value: unknown): value is QualityTier {
  return (QUALITY_TIERS as readonly number[]).includes(value as number);
}

/** Largest tier ≤ value, kept inside [min, max]. */
export function clampTier(value: number, min: QualityTier, max: QualityTier): QualityTier {
  const limited = Math.max(min, Math.min(max, value));
  let best: QualityTier = min;
  for (const tier of QUALITY_TIERS) {
    if (tier >= min && tier <= limited) best = tier;
  }
  return best;
}

export interface ScreenInfo {
  width: number;
  height: number;
  devicePixelRatio: number;
}

/**
 * Highest vertical resolution a 16:9 video can actually use on this screen,
 * in physical pixels. Width-limited on portrait or narrow screens.
 */
export function usefulDisplayHeight({ width, height, devicePixelRatio }: ScreenInfo): number {
  const dpr = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const effectiveHeight = Math.min(height, (width * 9) / 16);
  return Math.max(1, Math.floor(effectiveHeight * dpr));
}

/**
 * Pick the best available tier at or below target. Falls back to the lowest
 * available tier when everything is above target. Returns target when nothing
 * is known about availability.
 */
export function pickAvailableTier(target: QualityTier, available: readonly QualityTier[]): QualityTier {
  if (available.length === 0) return target;
  const sorted = [...available].sort((a, b) => a - b);
  let best = sorted[0]!;
  for (const tier of sorted) {
    if (tier <= target) best = tier;
  }
  return best;
}

export interface Decision {
  displayTier: QualityTier;
  targetTier: QualityTier;
  finalTier: QualityTier;
}

/** Full decision: display limit → settings bounds → source limit → availability. */
export function decideTier(
  screen: ScreenInfo,
  available: readonly QualityTier[],
  bounds: { min: QualityTier; max: QualityTier }
): Decision {
  const displayTier = clampTier(usefulDisplayHeight(screen), bounds.min, bounds.max);
  const highest = available.length ? Math.max(...available) : Infinity;
  const targetTier = clampTier(Math.min(displayTier, highest), bounds.min, bounds.max);
  return { displayTier, targetTier, finalTier: pickAvailableTier(targetTier, available) };
}
