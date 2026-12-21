import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { GECKO_ID, manifestFor } from "../scripts/targets.ts";

const base = JSON.parse(readFileSync(resolve(import.meta.dirname, "../src/manifest.json"), "utf8")) as Record<string, unknown>;

test("chrome manifest is the source manifest with the package version", () => {
  const manifest = manifestFor("chrome", base, "1.2.3");
  assert.deepEqual(manifest, { ...base, version: "1.2.3" });
  assert.equal(base.version, "0.0.0", "source manifest must not be mutated");
});

test("firefox manifest uses an event page, options_ui and a gecko id", () => {
  const manifest = manifestFor("firefox", base, "1.2.3");
  assert.equal(manifest.version, "1.2.3");
  assert.deepEqual(manifest.background, { scripts: ["background.js"], type: "module" });
  assert.equal(manifest.options_page, undefined);
  assert.deepEqual(manifest.options_ui, { page: "options/index.html", open_in_tab: true });
  assert.deepEqual(manifest.browser_specific_settings, {
    gecko: {
      id: GECKO_ID,
      strict_min_version: "140.0",
      data_collection_permissions: { required: ["none"] },
    },
  });
  assert.equal(typeof base.options_page, "string", "source manifest must not be mutated");
});

test("the description fits the stores' 132-character limit and matches package.json", () => {
  const description = String(base.description);
  const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, "../package.json"), "utf8")) as { description: string };
  assert.ok(description.length <= 132, `description is ${description.length} characters (Edge and Chrome allow 132)`);
  assert.equal(pkg.description, description);
});
