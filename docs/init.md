```md
# Smart Video Resolution Manager (Browser Extension)

## Project Overview

Build a browser extension that automatically selects the highest *useful* video resolution for the user instead of blindly using the highest available quality.

The extension should optimize video playback quality based on:

- video source resolution
- screen resolution
- device pixel ratio (DPR)
- player viewport size
- fullscreen state
- network conditions (optional later)
- user preferences

The core idea is simple:

> Always serve the highest video quality that makes visual sense for the current display, without wasting bandwidth on unnecessary pixels.

Example:

- 4K video on a 1080p screen → use 1080p
- 4K video on a 1440p screen → use 1440p
- 4K video on a 4K screen → use 2160p
- 1080p video on a 4K screen → use 1080p

This extension should focus primarily on **YouTube**, but the architecture must be generic enough to support **any HTML5 video player**.

---

## Core Problem

Most video platforms default to one of two bad behaviors:

1. force low quality to save bandwidth
2. force highest available quality regardless of usefulness

Both are inefficient.

Streaming 4K on a 1080p display wastes:

- bandwidth
- decode power
- battery
- CPU/GPU resources

Without any visible benefit.

The extension should intelligently determine the **maximum useful resolution** and automatically enforce it.

---

## Core Goal

Create a browser extension that:

- detects active video players
- analyzes the real display conditions
- calculates the maximum useful video resolution
- automatically selects the best quality
- keeps quality adaptive to viewport changes
- works across YouTube and generic HTML5 players

---

## Primary Use Cases

### YouTube

- Automatically select the best useful quality on video load
- Recalculate quality when:
  - entering fullscreen
  - exiting fullscreen
  - resizing window
  - changing monitor
  - changing DPR / zoom
- Prevent YouTube from forcing unnecessary 4K
- Override YouTube’s default auto-quality behavior
- Respect user caps (example: never exceed 1080p)

### Generic HTML5 Video Players

Support:

- `<video>` elements
- custom HTML5 players
- HLS / DASH based players where accessible
- embedded players on streaming sites

Detect:

- player size
- source size
- rendered viewport
- fullscreen state

Apply best-quality logic where possible.

---

## Main Features

## 1. Smart Resolution Detection

Calculate the highest useful resolution using:

- source video dimensions
- viewport dimensions
- device pixel ratio
- fullscreen state

Formula concept:

usableResolution = min(sourceResolution, viewportResolution × DPR)

Then map that result to the nearest sensible quality tier:

- 240p
- 360p
- 480p
- 720p
- 1080p
- 1440p
- 2160p

---

## 2. YouTube Quality Controller

YouTube-specific module should:

- detect YouTube player
- read available quality levels
- calculate best useful quality
- set quality automatically
- re-apply when YouTube tries to override
- hook into SPA navigation (`youtube.com/watch` changes)
- support Shorts if feasible

Must handle:

- initial page load
- autoplay next video
- dynamic route changes
- ads / pre-roll transitions
- player re-renders

---

## 3. Universal Video Detection

Detect and manage video players on non-YouTube sites:

- scan for HTML5 video elements
- observe DOM mutations
- attach listeners to newly added videos
- track active / visible players
- determine player viewport dimensions
- calculate best useful resolution

This should work as a generic fallback layer.

---

## 4. Dynamic Recalculation

Recalculate quality when:

- window resizes
- fullscreen toggles
- monitor changes
- DPR changes
- browser zoom changes
- player size changes
- orientation changes

Use:

- `ResizeObserver`
- `MutationObserver`
- fullscreen events
- visibility checks

---

## 5. User Preferences

Allow users to configure:

- maximum allowed resolution
- minimum allowed resolution
- prefer lower bandwidth mode
- prefer highest sharpness
- disable on mobile sites
- per-site overrides
- enable / disable YouTube
- enable / disable universal mode

Examples:

- never exceed 1080p
- force 720p on battery
- allow 4K only in fullscreen

---

## 6. Performance & Efficiency

The extension must be lightweight and efficient.

Avoid:

- aggressive polling
- constant DOM rescans
- unnecessary player hooks

Prefer:

- event-driven updates
- cached calculations
- debounced recalculation
- lazy observers

---

## Technical Architecture

## Extension Stack

- Manifest V3
- TypeScript
- Content Scripts
- Service Worker
- Storage API
- MutationObserver / ResizeObserver
- optional React settings page

---

## Suggested Architecture

/src
  /core
    resolution.ts         // resolution calculation engine
    presets.ts            // quality tiers
    viewport.ts           // viewport + DPR helpers
    observers.ts          // resize / mutation / fullscreen observers

  /youtube
    youtube-detect.ts     // detect YouTube player
    youtube-quality.ts    // quality control logic
    youtube-hooks.ts      // SPA navigation + reattach logic

  /universal
    video-detect.ts       // generic video detection
    player-adapters.ts    // adapters for common players
    universal-quality.ts  // generic fallback logic

  /storage
    settings.ts

  /ui
    popup
    options

---

## Core Logic Requirements

The extension must:

1. detect actual renderable resolution
2. cap by source resolution
3. cap by useful display resolution
4. select nearest valid quality tier
5. apply only when change is meaningful
6. avoid quality flapping
7. re-evaluate only when environment changes

---

## Quality Selection Rules

- Never choose quality above source resolution
- Never choose quality above useful display resolution
- Prefer nearest lower valid tier over higher wasteful tier
- Do not jump quality repeatedly
- Reapply only when needed
- Maintain stable playback

---

## Future Enhancements

- network-aware bitrate heuristics
- battery-aware quality caps
- codec-aware decisions (AV1 / VP9 / H264)
- FPS-aware logic (60fps vs 30fps)
- HDR-aware quality decisions
- per-platform adapters (Vimeo, Twitch, etc.)
- analytics/debug overlay
- quality decision inspector

---

## Success Criteria

The extension is successful if it:

- improves visual efficiency
- reduces wasted bandwidth
- prevents unnecessary high-resolution streaming
- preserves maximum visible sharpness
- works reliably on YouTube
- works reasonably on generic HTML5 players
- remains lightweight and stable

---

## Deliverable

Build a production-ready browser extension that intelligently manages video quality by selecting the highest useful resolution for the user’s actual display conditions, with first-class YouTube support and generic HTML5 video fallback.
```