import { ext } from "./browser-api.ts";
import type { QualityChoice } from "./quality.ts";

/** Sites whose quality button remembers the user's pick. */
export type ChoiceSite = "patreon" | "crunchyroll";

export type QualityChoices = Partial<Record<ChoiceSite, QualityChoice>>;

/** Kept in this browser only (storage.local): screens differ between devices. */
export const QUALITY_CHOICES_KEY = "qualityChoices";

export function normalizeChoice(raw: unknown): QualityChoice {
  return typeof raw === "number" && Number.isInteger(raw) && raw > 0 ? raw : "auto";
}

export async function loadQualityChoice(site: ChoiceSite): Promise<QualityChoice> {
  const result = await ext.storage.local.get(QUALITY_CHOICES_KEY);
  const stored = result[QUALITY_CHOICES_KEY] as Record<string, unknown> | undefined;
  return normalizeChoice(stored?.[site]);
}

export async function saveQualityChoice(site: ChoiceSite, choice: QualityChoice): Promise<void> {
  const result = await ext.storage.local.get(QUALITY_CHOICES_KEY);
  const stored = (result[QUALITY_CHOICES_KEY] ?? {}) as QualityChoices;
  await ext.storage.local.set({ [QUALITY_CHOICES_KEY]: { ...stored, [site]: choice } });
}
