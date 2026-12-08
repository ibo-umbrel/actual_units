import assert from "node:assert/strict";
import { test } from "node:test";
import { isYoutubeEmbedUrl, isYoutubeWatchUrl } from "../src/shared/youtube-url.ts";

const url = (href: string) => new URL(href);

test("watch pages are the YouTube player feature", () => {
  assert.equal(isYoutubeWatchUrl(url("https://www.youtube.com/watch?v=abc")), true);
  assert.equal(isYoutubeWatchUrl(url("https://m.youtube.com/watch?v=abc")), true);
  assert.equal(isYoutubeWatchUrl(url("https://www.youtube.com/embed/abc")), false);
  assert.equal(isYoutubeWatchUrl(url("https://www.youtube-nocookie.com/watch?v=abc")), false);
});

test("embed frames are the embedded player feature", () => {
  assert.equal(isYoutubeEmbedUrl(url("https://www.youtube.com/embed/abc?feature=oembed")), true);
  assert.equal(isYoutubeEmbedUrl(url("https://www.youtube-nocookie.com/embed/abc")), true);
  assert.equal(isYoutubeEmbedUrl(url("https://www.youtube.com/watch?v=abc")), false);
});

test("other YouTube pages and other sites are neither", () => {
  for (const href of [
    "https://www.youtube.com/",
    "https://www.youtube.com/@channel",
    "https://www.patreon.com/posts/some-post-123",
    "https://notyoutube.com/embed/abc",
    "https://notyoutube.com/watch?v=abc",
  ]) {
    assert.equal(isYoutubeWatchUrl(url(href)), false, href);
    assert.equal(isYoutubeEmbedUrl(url(href)), false, href);
  }
});
