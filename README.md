# Actual Units – True-to-Screen Video Quality

**Stop "Auto" quality from dropping your videos to low resolution.** Actual Units is a browser
extension for Chromium browsers and Firefox that sets video quality for you: the highest
resolution your screen can **actually** show — no more 360p blur on a 4K monitor, and no more 4K
streams wasted on a 1080p one.

| Video | Screen | Picked |
| --- | --- | --- |
| 4K | 1080p | 1080p |
| 4K | 1440p | 1440p |
| 4K | 4K (or 1440p @ 150% scaling) | 2160p |
| 1080p | 4K | 1080p |

## Supported sites

| Site | What it does |
| --- | --- |
| **YouTube** | Sets the player's quality to the best your screen can show and keeps it there. Works on watch pages and on YouTube videos embedded in other sites. |
| **Patreon** | Patreon's player has no quality menu, so the extension limits its stream to the qualities your screen can show, and adds a quality button to the video for picking any quality the video offers (or going back to *Auto Choose*). |
| **Crunchyroll** | Limits the stream to the qualities your screen can show and adds the same quality button to the video. The limit applies as each episode loads; picking a quality while an episode plays reloads the page to apply it. |
| **Other sites** | The extension detects the video and shows the sensible target in the popup, but generic HTML5 players have no quality control the extension can use. |

## How it decides

1. **Display limit** — screen height × device pixel ratio, using the 16:9 fit so portrait and
   ultrawide screens are handled correctly.
2. **Your limits** — kept between the minimum and maximum set in Settings.
3. **Source limit** — never above what the video offers.
4. **Availability** — the best quality the player offers at or below the target.

This is **Auto Choose**, on by default. Turn it off in the popup or Settings to leave quality to
the player; everything else keeps working, including the quality button on Patreon and Crunchyroll.

A quality picked with the quality button is remembered for that site in this browser, so later
videos and reloads start with it until you pick *Auto Choose* again.

It re-checks on navigation, resize, fullscreen, monitor changes and new videos, and only touches
the player when the quality actually needs to change.

## Features

- **Auto Choose** on or off from the popup or Settings.
- **Apply now** in the popup re-checks the current tab right away.
- Per-site switches for YouTube, Patreon, Crunchyroll and other sites.
- Minimum and maximum resolution, from 144p to 4320p (8K).
- Settings sync across your devices through your browser.
- Light and dark themes that follow your system.
- No account, no tracking and nothing sent anywhere.

## Install

Download the zip for your browser from
[Releases](https://github.com/IBO-Umbrel/actual_units/releases) and load it in the browser. The
steps for Chrome, Edge, Firefox and building from source are on the
[Installation](https://github.com/IBO-Umbrel/actual_units/wiki/Installation) wiki page.

## Documentation

The [wiki](https://github.com/IBO-Umbrel/actual_units/wiki) has the full user manual, how the
extension is built and why, and the project rules:

- [Using Actual Units](https://github.com/IBO-Umbrel/actual_units/wiki/Using-Actual-Units)
- [Settings](https://github.com/IBO-Umbrel/actual_units/wiki/Settings)
- [Troubleshooting](https://github.com/IBO-Umbrel/actual_units/wiki/Troubleshooting)
- [Privacy and permissions](https://github.com/IBO-Umbrel/actual_units/wiki/Privacy-and-Permissions)
- [Architecture](https://github.com/IBO-Umbrel/actual_units/wiki/Architecture)
- [Development](https://github.com/IBO-Umbrel/actual_units/wiki/Development)

## Support

If this saves you bandwidth, you can [support me](https://ibo-umbrel.github.io/support/).

## License

Copyright (C) 2026 IBO-Umbrel

Licensed under the [GNU General Public License v3.0](LICENSE). You can use, change and share it,
but anything you share that is based on it has to stay open source under the same license.

Versions up to and including 0.5.0 were released under the MIT License.
