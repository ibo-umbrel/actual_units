import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeChoice } from "../src/shared/quality-choices.ts";
import { autoDecision, streamTarget } from "../src/shared/quality.ts";

test("autoDecision keeps the automatic pick inside the user's limits", () => {
  const screen = { width: 3840, height: 2160, devicePixelRatio: 1 };
  assert.equal(autoDecision(screen, [], { minResolution: 240, maxResolution: 1080 }).finalTier, 1080);
  assert.equal(autoDecision(screen, [360, 720], { minResolution: 144, maxResolution: 2160 }).finalTier, 720);
});

test("a manual choice locks its height and ignores the automatic cap", () => {
  assert.deepEqual(streamTarget(480, 1080), { cap: null, lock: 480 });
  assert.deepEqual(streamTarget(2160, 1080), { cap: null, lock: 2160 }, "not limited by the max quality setting");
  assert.deepEqual(streamTarget(720, null), { cap: null, lock: 720 }, "works with Auto Choose off");
});

test("Auto Choose caps the stream, and no limit is set when it is off", () => {
  assert.deepEqual(streamTarget("auto", 1080), { cap: 1080, lock: null });
  assert.deepEqual(streamTarget("auto", null), { cap: null, lock: null });
});

test("a stored quality pick is a positive whole height, anything else reads as Auto Choose", () => {
  assert.equal(normalizeChoice(720), 720);
  assert.equal(normalizeChoice("auto"), "auto");
  for (const invalid of [undefined, null, 0, -480, 720.5, "720", {}]) assert.equal(normalizeChoice(invalid), "auto");
});
