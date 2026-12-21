import assert from "node:assert/strict";
import { test } from "node:test";
import { isDashManifest, limitManifest, manifestHeights } from "../src/shared/dash.ts";

const MANIFEST = `<?xml version="1.0" encoding="UTF-8"?>
<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="static">
  <Period id="0">
    <AdaptationSet contentType="video" mimeType="video/mp4" segmentAlignment="true">
      <ContentProtection schemeIdUri="urn:uuid:edef8ba9-79d6-4ace-a3c8-27dcd51d21ed"><cenc:pssh>AAAA</cenc:pssh></ContentProtection>
      <Representation id="v1" bandwidth="500000" codecs="avc1.4d401e" width="640" height="360"/>
      <Representation id="v2" bandwidth="2000000" codecs="avc1.4d401f" width="1280" height="720">
        <SegmentTemplate media="v2/$Number$.m4s" initialization="v2/init.mp4"/>
      </Representation>
      <Representation id="v3" bandwidth="5000000" codecs="avc1.640028" width="1920" height="1080">
        <SegmentTemplate media="v3/$Number$.m4s" initialization="v3/init.mp4"/>
      </Representation>
    </AdaptationSet>
    <AdaptationSet contentType="audio" mimeType="audio/mp4" lang="ja">
      <Representation id="a1" bandwidth="128000" codecs="mp4a.40.2" audioSamplingRate="48000"/>
    </AdaptationSet>
  </Period>
</MPD>`;

const ids = (text: string) => [...text.matchAll(/<Representation id="(\w+)"/g)].map((match) => match[1]);

test("recognises DASH manifests only", () => {
  assert.equal(isDashManifest(MANIFEST), true);
  assert.equal(isDashManifest("#EXTM3U\n#EXT-X-STREAM-INF:RESOLUTION=1280x720\nv.m3u8"), false);
  assert.deepEqual(manifestHeights("not a manifest"), []);
});

test("lists every video height, ignoring audio", () => {
  assert.deepEqual(manifestHeights(MANIFEST), [360, 720, 1080]);
});

test("a cap removes taller video representations and keeps audio and protection", () => {
  const limited = limitManifest(MANIFEST, { cap: 720, lock: null });
  assert.deepEqual(ids(limited), ["v1", "v2", "a1"]);
  assert.match(limited, /<ContentProtection/);
  assert.match(limited, /v2\/init\.mp4/);
  assert.doesNotMatch(limited, /v3\/init\.mp4/);
});

test("a cap below every height keeps the lowest one", () => {
  assert.deepEqual(ids(limitManifest(MANIFEST, { cap: 240, lock: null })), ["v1", "a1"]);
});

test("a lock keeps only the best height at or below it", () => {
  assert.deepEqual(ids(limitManifest(MANIFEST, { cap: null, lock: 720 })), ["v2", "a1"]);
  assert.deepEqual(ids(limitManifest(MANIFEST, { cap: null, lock: 900 })), ["v2", "a1"], "720p is the best that fits");
  assert.deepEqual(ids(limitManifest(MANIFEST, { cap: null, lock: 144 })), ["v1", "a1"], "lowest when none fit");
  assert.deepEqual(ids(limitManifest(MANIFEST, { cap: 360, lock: 1080 })), ["v3", "a1"], "the lock wins over the cap");
});

test("no limit, or nothing above it, leaves the text untouched", () => {
  assert.equal(limitManifest(MANIFEST, { cap: null, lock: null }), MANIFEST);
  assert.equal(limitManifest(MANIFEST, { cap: 2160, lock: null }), MANIFEST);
});

test("reads the height from the adaptation set when representations have none", () => {
  const manifest = `<MPD><Period>
    <AdaptationSet mimeType="video/mp4" height="1080"><Representation id="hi" bandwidth="6000000"/></AdaptationSet>
    <AdaptationSet mimeType="video/mp4" height="480"><Representation id="lo" bandwidth="900000"/></AdaptationSet>
  </Period></MPD>`;
  assert.deepEqual(manifestHeights(manifest), [480, 1080]);
  // A set with nothing left is removed whole.
  const limited = limitManifest(manifest, { cap: 720, lock: null });
  assert.deepEqual(ids(limited), ["lo"]);
  assert.doesNotMatch(limited, /height="1080"/);
});
