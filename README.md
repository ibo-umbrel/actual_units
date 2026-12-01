# Actual Units – Smart Video Resolution

A Manifest V3 browser extension for Chromium browsers and Firefox that automatically picks the highest video quality
your screen can **actually** show — no more 4K streams on a 1080p monitor, and no more 480p on a 4K one.

| Video | Screen | Picked |
| --- | --- | --- |
| 4K | 1080p | 1080p |
| 4K | 1440p | 1440p |
| 4K | 4K (or 1440p @ 150% scaling) | 2160p |
| 1080p | 4K | 1080p |

YouTube is fully supported. On other sites the extension detects the video and shows the sensible
target in the popup, but most generic HTML5 players expose no quality API to control.

## How it decides

1. **Display limit** — screen height × device pixel ratio, using the 16:9 fit so portrait and
   ultrawide screens are handled correctly.
2. **Your limits** — kept between the minimum and maximum set in Settings.
3. **Source limit** — never above what the video offers.
4. **Availability** — the best quality the player offers at or below the target.

It re-checks on navigation, resize, fullscreen, monitor/DPR changes and new videos, and only
touches the player when the quality actually needs to change.

## Install

- **Chrome / Edge / other Chromium:** download `actual-units-vX.Y.Z-chrome.zip` from
  [Releases](https://github.com/IBO-Umbrel/actual_units/releases), unzip it, open
  `chrome://extensions`, enable *Developer mode* and click *Load unpacked* on the unzipped folder.
- **Firefox (140+):** download `actual-units-vX.Y.Z-firefox.zip`, open `about:debugging#/runtime/this-firefox`,
  click *Load Temporary Add-on…* and pick the zip (or its `manifest.json`). Temporary add-ons are
  removed when Firefox restarts; a permanent install needs the signed build from addons.mozilla.org.
  If videos aren't detected, allow the add-on access to all sites under *Permissions* in `about:addons`.
- **From source:** see below, then load `dist/chrome/` or `dist/firefox/`.

## Development

Requires Node.js ≥ 22.18 and pnpm. Everything is TypeScript, including the build scripts, which
Node runs directly.

```sh
pnpm install
pnpm dev            # rebuild Chrome build on change into dist/chrome/
pnpm dev:firefox    # same for Firefox into dist/firefox/
pnpm build          # production build of both browsers
pnpm check          # typecheck + tests + production build
pnpm package        # build and zip each browser into release/
pnpm icons          # regenerate src/icons/*.png from scripts/icons.ts
pnpm publish:edge   # upload release/…-chrome.zip to Edge Add-ons and submit it (needs EDGE_* env vars)
```

```
src/
  background/   service worker (install handler)
  content/      content script: decision loop, YouTube bridge client
  inpage/       script injected into YouTube's page to reach the player API
  popup/        toolbar popup
  options/      settings page
  shared/       tiers & decision logic, settings, message constants
  manifest.json Chromium manifest; version is filled in from package.json at build time
tests/          unit tests (node:test)
scripts/        build & packaging; targets.ts derives the Firefox manifest from the Chromium one
```

## Releasing

1. Bump `version` in `package.json` and add a `CHANGELOG.md` entry.
2. Commit, then tag and push: `git tag v0.3.0 && git push --follow-tags`.
3. The *Release* workflow builds, tests and publishes a GitHub release with the Chrome and Firefox
   zips attached, then uploads the Chrome zip to Microsoft Edge Add-ons and submits it for
   certification (skipped when the Edge secrets are not set).

### Microsoft Edge Add-ons setup (once)

The API can only update an existing listing, so the first version has to be published by hand in
Partner Center.

1. In Partner Center open Microsoft Edge → **Publish API**, turn on the new experience if asked,
   and select **Create API credentials**. Copy the **Client ID** and the **API key** (it has an
   expiry date: create a new one and update the secret before it runs out).
2. Copy the extension's **Product ID** from Microsoft Edge → Overview → the extension → Extension
   identity.
3. In the GitHub repository, add them under Settings → Secrets and variables → Actions as
   `EDGE_CLIENT_ID`, `EDGE_API_KEY` and `EDGE_PRODUCT_ID`.

The certification notes sent to Microsoft are the release's `CHANGELOG.md` section.
4. Upload `release/actual-units-vX.Y.Z-firefox.zip` to addons.mozilla.org. Keep the add-on ID in
   `scripts/targets.ts` unchanged, or AMO treats it as a different add-on.

## Chrome Web Store privacy answers

Texts for the *Privacy practices* tab of the developer dashboard.

**Single purpose**

Actual Units automatically sets online video to the highest quality your screen can actually
display. It reads your screen resolution and pixel density, compares them with the quality levels
the video offers, and picks the best match. That way you don't waste bandwidth on resolutions your
display can't show, and you don't get stuck on low quality either. On YouTube it applies the
quality automatically. On other sites it only shows the recommended quality in the popup.

**Storage justification**

The `storage` permission (chrome.storage.sync) saves the user's settings: whether the extension is
on, whether it's on for YouTube, whether it's on for other sites, the minimum and maximum quality,
and debug logging. Syncing keeps these settings the same on all of the user's devices. Nothing else
is stored. No browsing history, video data or personal information is saved.

**Host permission justification**

The content script runs on all sites because videos can be embedded on any page. On each page it
finds the main `<video>` element and recalculates the right quality when the video loads, the
window is resized, fullscreen is toggled or the window moves to another display. On YouTube it
injects a small script that ships with the extension (`inpage/youtube-bridge.js`) to read the
available quality levels and set the chosen one through the player's own API. On other sites it
only reads the video's dimensions to show a recommendation in the popup. The extension doesn't
read, collect or send page content. It makes no network requests and sends nothing to any server.

**Remote code**

No, I am not using remote code. All JavaScript is bundled in the package, including the YouTube
bridge, which is loaded from the extension's own files through `web_accessible_resources`. The
code has no `eval`, no `new Function`, no remote `<script>` tags and no `fetch` calls.

## Support

If this saves you bandwidth, you can [support me on Patreon](https://www.patreon.com/c/IBO_Umbrel).

## License

[MIT](LICENSE)
