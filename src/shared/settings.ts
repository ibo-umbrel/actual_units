import { ext } from "./browser-api.ts";
import { isQualityTier, type QualityTier } from "./tiers.ts";

export interface ExtensionSettings {
  /** Pick the best quality for the screen automatically. Off leaves quality to the player (and the user). */
  autoChoose: boolean;
  youtubeEnabled: boolean;
  patreonEnabled: boolean;
  crunchyrollEnabled: boolean;
  universalEnabled: boolean;
  minResolution: QualityTier;
  maxResolution: QualityTier;
  debug: boolean;
}

export const SETTINGS_KEY = "settings";

export const DEFAULT_SETTINGS: Readonly<ExtensionSettings> = {
  autoChoose: true,
  youtubeEnabled: true,
  patreonEnabled: true,
  crunchyrollEnabled: true,
  universalEnabled: true,
  minResolution: 240,
  maxResolution: 2160,
  debug: false,
};

type BooleanSetting = "autoChoose" | "youtubeEnabled" | "patreonEnabled" | "crunchyrollEnabled" | "universalEnabled" | "debug";

/** Merge stored data with defaults, dropping invalid values. */
export function normalizeSettings(raw: unknown): ExtensionSettings {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const bool = (key: BooleanSetting, legacyKey?: string) => {
    if (typeof input[key] === "boolean") return input[key] as boolean;
    if (legacyKey && typeof input[legacyKey] === "boolean") return input[legacyKey] as boolean;
    return DEFAULT_SETTINGS[key];
  };
  const tier = (key: "minResolution" | "maxResolution") => {
    const value = Number(input[key]);
    return isQualityTier(value) ? value : DEFAULT_SETTINGS[key];
  };

  let minResolution = tier("minResolution");
  let maxResolution = tier("maxResolution");
  if (minResolution > maxResolution) [minResolution, maxResolution] = [maxResolution, minResolution];

  return {
    autoChoose: bool("autoChoose", "enabled"), // stored as "enabled" before 0.6.0
    youtubeEnabled: bool("youtubeEnabled"),
    patreonEnabled: bool("patreonEnabled"),
    crunchyrollEnabled: bool("crunchyrollEnabled"),
    universalEnabled: bool("universalEnabled"),
    debug: bool("debug"),
    minResolution,
    maxResolution,
  };
}

export async function loadSettings(): Promise<ExtensionSettings> {
  const result = await ext.storage.sync.get(SETTINGS_KEY);
  return normalizeSettings(result[SETTINGS_KEY]);
}

export async function saveSettings(patch: Partial<ExtensionSettings>): Promise<ExtensionSettings> {
  const next = normalizeSettings({ ...(await loadSettings()), ...patch });
  await ext.storage.sync.set({ [SETTINGS_KEY]: next });
  return next;
}
