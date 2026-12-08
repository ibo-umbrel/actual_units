import assert from "node:assert/strict";
import { test } from "node:test";
import { capMasterPlaylist, isMasterPlaylist, levelCapIndex, playlistHeights } from "../src/shared/hls.ts";

const master = [
  "#EXTM3U",
  "#EXT-X-VERSION:6",
  '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="en",URI="audio.m3u8"',
  "#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360",
  "360.m3u8",
  "#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720",
  "720.m3u8",
  "#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080",
  "1080.m3u8",
  "#EXT-X-STREAM-INF:BANDWIDTH=12000000,RESOLUTION=3840x2160",
  "2160.m3u8",
  '#EXT-X-I-FRAME-STREAM-INF:BANDWIDTH=900000,RESOLUTION=3840x2160,URI="iframe2160.m3u8"',
  "",
].join("\n");

test("renditions above the cap are removed with their URI lines", () => {
  const capped = capMasterPlaylist(master, 1080);
  assert.ok(capped.includes("1080.m3u8") && capped.includes("720.m3u8") && capped.includes("360.m3u8"));
  assert.ok(!capped.includes("2160"));
  assert.ok(capped.includes("audio.m3u8"));
});

test("keeps the shortest rendition when all are above the cap", () => {
  const capped = capMasterPlaylist(master, 144);
  assert.ok(capped.includes("360.m3u8"));
  assert.ok(!capped.includes("720.m3u8") && !capped.includes("1080.m3u8"));
});

test("leaves media playlists, unchanged masters and CRLF text alone", () => {
  const media = "#EXTM3U\n#EXTINF:6,\nseg0.ts\n";
  assert.equal(isMasterPlaylist(media), false);
  assert.equal(capMasterPlaylist(media, 720), media);
  assert.equal(capMasterPlaylist(master, 4320), master);
  const crlf = master.replaceAll("\n", "\r\n");
  const capped = capMasterPlaylist(crlf, 720);
  assert.ok(!capped.includes("1080.m3u8") && capped.includes("720.m3u8\r\n"));
});

test("levelCapIndex picks the best fitting level for hls.js capping", () => {
  const levels = [{ height: 270 }, { height: 480 }, { height: 720 }, { height: 1080 }];
  assert.equal(levelCapIndex(levels, 720), 2);
  assert.equal(levelCapIndex(levels, 4320), 3);
  assert.equal(levelCapIndex(levels, 100), 0);
  assert.equal(levelCapIndex(levels, null), -1);
  assert.equal(levelCapIndex([], 720), -1);
});

test("playlistHeights lists every rendition height once, ignoring I-frame streams", () => {
  const duplicate = master.replace(
    "1080.m3u8",
    "1080.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=6000000,RESOLUTION=1920x1080\n1080b.m3u8"
  );
  assert.deepEqual(playlistHeights(duplicate), [360, 720, 1080, 2160]);
  assert.deepEqual(playlistHeights(capMasterPlaylist(master, 1080)), [360, 720, 1080]);
  assert.deepEqual(playlistHeights("#EXTM3U\n#EXTINF:6,\nseg0.ts\n"), []);
});
