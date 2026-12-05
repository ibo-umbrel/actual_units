# Store review notes

Actual Units (MV3) stops auto quality from dropping videos to low resolution: it selects the
highest sensible quality based on display resolution, device pixel ratio and the stream tiers the
video offers, on YouTube and Patreon.

## How to test

1. Install the unpacked extension from `dist/chrome/` or `dist/firefox/` (or the matching zip from the GitHub release).
2. Open a YouTube watch page, e.g. https://www.youtube.com/watch?v=rwORRuGwUrM
3. Start playback and open the extension popup.
4. Verify:
   - "Enabled" is on by default.
   - The popup shows the quality applied on this tab and the maximum your screen fits.
   - "Apply now" re-evaluates the active tab immediately.
5. Patreon: open a post with a video (https://www.patreon.com/TKOhhh/posts/daredevil-1x2-173759691), set
   *Maximum resolution* to 480p in the settings, reload and play. With *Debug logging* on, the console
   shows `[svrm] hls master playlist` with `changed: true`; the player only loads the 480p and lower
   renditions. Changing the limit and pressing *Apply now* affects the playing video.
6. Resize the window, toggle fullscreen or move to another display — quality is recalculated.

## Behaviour

- Runs as a content script reacting to video, player and navigation events.
- On YouTube a small page-context bridge (`inpage/youtube-bridge.js`) calls the player's quality API.
- On patreon.com `inpage/hls-filter.js` (a content script in the page's own context, run at
  `document_start`) wraps `fetch`/`XMLHttpRequest` to remove renditions above the cap from HLS master
  playlists, and finds the page's hls.js instance to apply cap changes to a playing video. Nothing is
  sent anywhere.
- If the extension is reloaded while a tab is open, refresh that tab once.

## Permissions

- `storage` — settings sync.
- Host access to all sites — detect `<video>` elements; quality control exists for YouTube (watch pages and embeds) and Patreon (HLS playlist cap via `inpage/hls-filter.js`).
- No accounts, API keys, paid services or test credentials required.

## Limitations

- Patreon: the cap is a ceiling; the player's own adaptive switching can still pick lower renditions.
- Other sites: the sensible target is computed and shown in the popup, but generic HTML5
  players expose no standard quality API, so nothing is forced.
