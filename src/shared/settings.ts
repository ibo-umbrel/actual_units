import { ext } from "./browser-api.ts";
import { isQualityTier, type QualityTier } from "./tiers.ts";

export interface ExtensionSettings {
  enabled: boolean;
  youtubeEnabled: boolean;
  patreonEnabled: boolean;
  universalEnabled: boolean;
  minResolution: QualityTier;
  maxResolution: QualityTier;
  debug: boolean;
}

export const SETTINGS_KEY = "settings";

export const DEFAULT_SETTINGS: Readonly<ExtensionSettings> = {
  enabled: true,
  youtubeEnabled: true,
  patreonEnabled: true,
  universalEnabled: true,
  minResolution: 240,
  maxResolution: 2160,
  debug: false,
};

/** Merge stored data with defaults, dropping invalid values. */
export function normalizeSettings(raw: unknown): ExtensionSettings {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const bool = (key: "enabled" | "youtubeEnabled" | "patreonEnabled" | "universalEnabled" | "debug") =>
    typeof input[key] === "boolean" ? (input[key] as boolean) : DEFAULT_SETTINGS[key];
  const tier = (key: "minResolution" | "maxResolution") => {
    const value = Number(input[key]);
    return isQualityTier(value) ? value : DEFAULT_SETTINGS[key];
  };

  let minResolution = tier("minResolution");
  let maxResolution = tier("maxResolution");
  if (minResolution > maxResolution) [minResolution, maxResolution] = [maxResolution, minResolution];

  return {
    enabled: bool("enabled"),
    youtubeEnabled: bool("youtubeEnabled"),
    patreonEnabled: bool("patreonEnabled"),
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
