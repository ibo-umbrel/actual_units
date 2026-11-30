# Store review notes

Actual Units (MV3) automatically selects the highest sensible video quality based on
display resolution, device pixel ratio and the stream tiers the video offers.

## How to test

1. Install the unpacked extension from `dist/chrome/` or `dist/firefox/` (or the matching zip from the GitHub release).
2. Open a YouTube watch page, e.g. https://www.youtube.com/watch?v=rwORRuGwUrM
3. Start playback and open the extension popup.
4. Verify:
   - "Enabled" is on by default.
   - The popup shows the quality applied on this tab and the maximum your screen fits.
   - "Apply now" re-evaluates the active tab immediately.
5. Resize the window, toggle fullscreen or move to another display — quality is recalculated.

## Behaviour

- Runs as a content script reacting to video, player and navigation events.
- On YouTube a small page-context bridge (`inpage/youtube-bridge.js`) calls the player's quality API.
- If the extension is reloaded while a tab is open, refresh that tab once.

## Permissions

- `storage` — settings sync.
- Host access to all sites — detect `<video>` elements; YouTube is the only site with quality control.
- No accounts, API keys, paid services or test credentials required.

## Limitations

- Non-YouTube sites: the sensible target is computed and shown in the popup, but generic HTML5
  players expose no standard quality API, so nothing is forced.
