# Store publication assets

Everything needed for the Chrome Web Store, Microsoft Edge Add-ons and addons.mozilla.org listings.

| File | Size | Use |
| --- | --- | --- |
| [logo-300x300.png](logo-300x300.png) | 300 × 300, transparent | Store logo (Edge Add-ons) |
| [promo-mini-300x188.png](promo-mini-300x188.png) | 300 × 188 | Mini promotional tile |
| [promo-small-440x280.png](promo-small-440x280.png) | 440 × 280 | Small promotional tile |
| [promo-large-1400x560.png](promo-large-1400x560.png) | 1400 × 560 | Large promotional tile (marquee) |

The 128 × 128 store icon is the extension icon itself: [src/icons/icon128x128.png](../../src/icons/icon128x128.png).

The images are rendered from [source/](source/): the logo is the same mark as `scripts/icons.ts`, and the
tiles use the extension's design tokens (`src/styles/tokens.css`) and the Fluent popup and quality menu.
After editing a source file, run:

```sh
pnpm store-assets   # needs Chrome or Edge installed; set BROWSER_PATH to choose one
```

## Title

**Actual Units - True-to-Screen Video Quality** (43 characters)

It says what the extension does (quality matched to the screen) in plain words, and fits every
store's name limit, including AMO's 50 characters. Other options:

- Actual Units - Best Video Quality for Your Screen (49)
- Actual Units - Auto HD That Fits Your Screen (44)

This is the name in `src/manifest.json` (previously `Actual Units - Smart Video Resolution`).

## Summary (132 characters max)

Stops auto quality from dropping your videos to low resolution. Sets the best quality your screen can show on YouTube and Patreon.

## Description

```text
Actual Units sets video quality to the highest resolution your screen can actually show. No more 360p blur on a 4K monitor, and no 4K streams wasted on a 1080p one.

HOW IT PICKS
• Reads your screen resolution and pixel density, scaling included
• Keeps the result between the minimum and maximum you set
• Never goes above what the video offers
• Re-checks on resize, fullscreen, monitor changes and new videos

SUPPORTED SITES
• YouTube: sets the player's quality on watch pages and on embedded videos
• Patreon: limits the stream to what your screen can show, and adds a quality button to the video so you can pick any quality yourself
• Other sites: shows the recommended quality in the popup (these players offer no way to set quality)
• Crunchyroll: limits the stream to what your screen can show, with the same quality button

CONTROLS
• Auto Choose: turn automatic quality on or off from the popup or Settings
• Apply now: re-checks the current tab right away
• Settings: turn each site on or off, set minimum and maximum resolution (144p to 4320p)
• Light and dark themes that follow your system

PRIVACY
No account, no tracking, no data collection. Your settings are stored by your browser and nothing is sent anywhere.

Open source (GPL-3.0): https://github.com/IBO-Umbrel/actual_units
```

Fits the Edge minimum of 250 characters and stays well under every store's maximum. Section headings are
in capitals because the store description fields are plain text with no formatting.
