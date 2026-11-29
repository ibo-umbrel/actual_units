# Actual Units – Smart Video Resolution

A Chromium (Manifest V3) browser extension that automatically picks the highest video quality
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

- **From a release:** download `actual-units-vX.Y.Z.zip` from
  [Releases](https://github.com/IBO-Umbrel/actual_units/releases), unzip it, open
  `chrome://extensions`, enable *Developer mode* and click *Load unpacked* on the unzipped folder.
- **From source:** see below, then load `dist/`.

## Development

Requires Node.js ≥ 22.18 and pnpm.

```sh
pnpm install
pnpm dev        # rebuild on change into dist/
pnpm check      # typecheck + tests + production build
pnpm package    # build and zip into release/
```

```
src/
  background/   service worker (install handler)
  content/      content script: decision loop, YouTube bridge client
  inpage/       script injected into YouTube's page to reach the player API
  popup/        toolbar popup
  options/      settings page
  shared/       tiers & decision logic, settings, message constants
  manifest.json version is filled in from package.json at build time
tests/          unit tests (node:test)
scripts/        build & packaging
```

## Releasing

1. Bump `version` in `package.json` and add a `CHANGELOG.md` entry.
2. Commit, then tag and push: `git tag v0.3.0 && git push --follow-tags`.
3. The *Release* workflow builds, tests and publishes a GitHub release with the zip attached.

## Support

If this saves you bandwidth, you can [buy me a coffee](https://buymeacoffee.com/ibo_umbrel).

## License

[MIT](LICENSE)
