# Changelog

All notable changes to this project are documented here. Format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [SemVer](https://semver.org/).

## [Unreleased]

## [1.1.1] - 2026-12-21

### Fixed
- The extension description was 143 characters, over the 132 that Microsoft Edge Add-ons and the
  Chrome Web Store allow, so the 1.1.0 upload to Edge was rejected. It is now 125 characters, and a
  test checks the limit.

## [1.1.0] - 2026-12-21

### Added
- Crunchyroll support: the page-context `inpage/dash-filter.js` limits the video qualities in the
  player's DASH manifest to what the screen can show, and the quality button from Patreon is drawn
  over Crunchyroll videos. A new limit applies from the next episode; a quality picked while an
  episode plays reloads the tab to apply it. New *Control Crunchyroll quality* switch in Settings.

### Changed
- The quality picked with the quality button (Patreon and Crunchyroll) is remembered per site in
  this browser (`storage.local`, not synced), so later videos and reloads start with it. It used to
  last only until the page was reloaded.
- Patreon and Crunchyroll share one stream-player feature (`src/content/players/stream-player.ts`)
  and the fetch/XHR wrapping in `src/inpage/response-rewriter.ts`.

## [1.0.1] - 2026-12-08

### Added
- Quality button on Patreon videos: pick any quality the video offers, or *Auto Choose*. The
  choice applies to the playing video at once, wins over automatic selection and the min/max
  limits, and lasts until *Auto Choose* is picked again or the page is reloaded.
- Store listing assets in `docs/publication/` (logo, small and large promotional tiles, title and
  description), rendered from their sources with `pnpm store-assets`.

### Changed
- Licensed under GPL-3.0 (was MIT). Versions up to and including 0.5.0 stay under MIT.
- Windows 11 (Fluent) redesign of the popup, the settings page and the Patreon quality button:
  shared design tokens in `src/styles/tokens.css`, toggle switches, Fluent buttons and drop-downs,
  an Acrylic quality menu, light and dark themes that follow the system, visible keyboard focus,
  high-contrast support and reduced motion.
- Renamed to **Actual Units - True-to-Screen Video Quality** (was *Actual Units - Smart Video Resolution*).
- The "Enabled" switch is now **Auto Choose** (on by default). Turning it off only stops automatic
  quality selection: YouTube players get their own *Auto* back, Patreon streams are no longer
  limited, and the Patreon quality button, status and other features keep working. A stored
  "off" from the old switch carries over.
- Player support is split into separate features (YouTube, embedded YouTube, Patreon, other HTML5
  players) behind one `PlayerFeature` interface in `src/content/players/`; shared quality
  selection lives in `src/shared/quality.ts`. The popup now names embedded YouTube players.
- On Patreon, a captured hls.js player is limited through its API and keeps every rendition in its
  playlist, so raising the limit no longer reloads the stream (which blanked the video).
- The content script no longer matches a top-level `youtube.com/embed/` page twice.

### Fixed
- Raising the maximum quality (or *Apply now* after raising it) had no effect on a playing Patreon
  video until the page was refreshed. Lowering the cap switched hls.js to a fixed level through
  `nextLevel`, and the raised cap never released it; the player now returns to adaptive switching.

## [0.5.0] - 2026-12-05

### Added
- Patreon support. Patreon's player has no quality API, so on `patreon.com` a page-context script
  (`inpage/hls-filter.js`, run at `document_start`) removes renditions taller than your screen can
  show from the video's HLS master playlist before the player sees it. Cap changes, including
  *Apply now*, reach a video that is already playing (by finding the page's hls.js instance).
  New setting "Control Patreon quality".
- Quality control for YouTube players embedded in other sites, such as Patreon posts: the content
  script now also runs inside `youtube.com/embed/*` and `youtube-nocookie.com/embed/*` frames.

### Changed
- New description: the extension is a fix for "Auto" quality dropping videos to low resolution.

## [0.4.2] - 2026-12-01

### Added
- Releases are published to Microsoft Edge Add-ons automatically: the *Release* workflow uploads
  the Chromium zip and submits it for certification through the Edge Add-ons API
  (`scripts/publish-edge.ts`, `pnpm publish:edge`). Skipped when the `EDGE_*` secrets are not set.

## [0.4.1] - 2026-12-01

### Changed
- New extension icon: a blue tile with "fit to screen" corner brackets around a play button,
  drawn by `scripts/icons.ts` (`pnpm icons`) with no image dependencies.

## [0.4.0] - 2026-11-30

### Added
- Firefox build (Firefox 140+): `pnpm build` now writes `dist/chrome/` and `dist/firefox/`, and
  `pnpm package` produces one zip per browser. The Firefox manifest is derived from the Chromium
  one (event-page background, `options_ui`, gecko ID, `data_collection_permissions`).
- Extension APIs go through a small shim that uses Firefox's promise-based `browser` namespace
  when available.

### Changed
- Build and packaging scripts are TypeScript (`scripts/*.ts`, run directly by Node) and are type
  checked with the rest of the project.

## [0.3.1] - 2026-11-30

### Changed
- Donate link (install tab, popup button, README) now points to Patreon instead of Buy Me a Coffee.

### Added
- README section with the Chrome Web Store privacy answers.

## [0.3.0] - 2026-11-29

### Fixed
- YouTube quality labels were mapped one tier too high (`medium` was treated as 480p, `large`/480p
  was ignored), so the extension often picked a lower quality than intended.
- When every available quality was above the target, an unavailable quality could be requested;
  the lowest available one is now used.
- Re-injecting the YouTube bridge no longer stacks duplicate message listeners.
- Options page saved only the max resolution; min/max are now validated and kept in order.

### Changed
- Display limit uses the 16:9 fit of the screen, so portrait, narrow and ultrawide screens get a
  sensible tier.
- Quality is only re-applied when it actually differs from the current one, and quality passes
  are serialized — no more full-page `MutationObserver` firing on every DOM change.
- Reacts to device-pixel-ratio changes (moving between monitors).
- Settings are cached and updated live via `storage.onChanged` instead of read on every pass.
- Popup shows what was applied on the current tab; options page exposes all settings, plus
  4320p (8K) and 144p tiers.
- Console logging is silent by default (enable "Debug logging" in settings).
- Removed the unused `tabs` permission.
- Project reorganized: one shared module set bundled with esbuild, dead duplicate modules removed,
  version taken from `package.json`, unit tests, CI and automated GitHub releases.
- Licensed under MIT.

## [0.2.2]

- Previous store release.
