import assert from "node:assert/strict";
import { test } from "node:test";
import { isYoutubePlayerUrl } from "../src/shared/youtube-url.ts";

const url = (href: string) => new URL(href);

test("watch pages and embed frames are YouTube players", () => {
  assert.equal(isYoutubePlayerUrl(url("https://www.youtube.com/watch?v=abc")), true);
  assert.equal(isYoutubePlayerUrl(url("https://m.youtube.com/watch?v=abc")), true);
  assert.equal(isYoutubePlayerUrl(url("https://www.youtube.com/embed/abc?feature=oembed")), true);
  assert.equal(isYoutubePlayerUrl(url("https://www.youtube-nocookie.com/embed/abc")), true);
});

test("other YouTube pages and other sites are not", () => {
  assert.equal(isYoutubePlayerUrl(url("https://www.youtube.com/")), false);
  assert.equal(isYoutubePlayerUrl(url("https://www.youtube.com/@channel")), false);
  assert.equal(isYoutubePlayerUrl(url("https://www.youtube-nocookie.com/watch?v=abc")), false);
  assert.equal(isYoutubePlayerUrl(url("https://www.patreon.com/posts/some-post-123")), false);
  assert.equal(isYoutubePlayerUrl(url("https://notyoutube.com/embed/abc")), false);
});
