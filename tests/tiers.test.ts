import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeSettings } from "../src/shared/settings.ts";
import { clampTier, decideTier, pickAvailableTier, usefulDisplayHeight } from "../src/shared/tiers.ts";

const bounds = { min: 144, max: 4320 } as const;
const all = [144, 240, 360, 480, 720, 1080, 1440, 2160] as const;

test("4K video on common displays picks the display's tier", () => {
  assert.equal(decideTier({ width: 1920, height: 1080, devicePixelRatio: 1 }, all, bounds).finalTier, 1080);
  assert.equal(decideTier({ width: 2560, height: 1440, devicePixelRatio: 1 }, all, bounds).finalTier, 1440);
  assert.equal(decideTier({ width: 3840, height: 2160, devicePixelRatio: 1 }, all, bounds).finalTier, 2160);
  // 4K panel at 150% scaling reports 2560×1440 CSS px
  assert.equal(decideTier({ width: 2560, height: 1440, devicePixelRatio: 1.5 }, all, bounds).finalTier, 2160);
});

test("source caps the result", () => {
  const screen = { width: 3840, height: 2160, devicePixelRatio: 1 };
  assert.equal(decideTier(screen, [144, 240, 360, 480, 720, 1080], bounds).finalTier, 1080);
});

test("narrow / portrait / ultrawide screens use the 16:9 fit", () => {
  assert.equal(usefulDisplayHeight({ width: 1080, height: 1920, devicePixelRatio: 1 }), 607);
  assert.equal(decideTier({ width: 3440, height: 1440, devicePixelRatio: 1 }, all, bounds).finalTier, 1440);
  assert.equal(decideTier({ width: 1366, height: 768, devicePixelRatio: 1 }, all, bounds).finalTier, 720);
});

test("settings bounds are respected", () => {
  const screen = { width: 3840, height: 2160, devicePixelRatio: 1 };
  assert.equal(decideTier(screen, all, { min: 240, max: 1080 }).finalTier, 1080);
  assert.equal(clampTier(100, 360, 2160), 360);
});

test("pickAvailableTier never returns an unavailable tier", () => {
  assert.equal(pickAvailableTier(480, [720, 1080]), 720);
  assert.equal(pickAvailableTier(1080, [360, 720, 1440]), 720);
  assert.equal(pickAvailableTier(1080, []), 1080);
});

test("normalizeSettings fills defaults and fixes bad values", () => {
  const s = normalizeSettings({ autoChoose: false, minResolution: 1080, maxResolution: 480, debug: "yes" });
  assert.equal(s.autoChoose, false);
  assert.equal(s.minResolution, 480);
  assert.equal(s.maxResolution, 1080);
  assert.equal(s.debug, false);
  assert.equal(normalizeSettings(undefined).maxResolution, 2160);
  assert.equal(normalizeSettings({ maxResolution: 999 }).maxResolution, 2160);
});

test("Auto Choose is on by default and keeps a choice stored under the old name", () => {
  assert.equal(normalizeSettings(undefined).autoChoose, true);
  assert.equal(normalizeSettings({ enabled: false }).autoChoose, false);
  assert.equal(normalizeSettings({ enabled: false, autoChoose: true }).autoChoose, true);
  assert.equal("enabled" in normalizeSettings({ enabled: false }), false);
});
