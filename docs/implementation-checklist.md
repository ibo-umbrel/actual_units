# Smart Video Resolution Manager - Implementation Checklist

This checklist includes only required scope from `docs/init.md`.

## Phase 1 - Extension Foundation

- [ ] Create MV3 manifest and wire entry points
- [ ] Create background service worker bootstrap
- [ ] Create content script bootstrap
- [ ] Add popup and options pages (minimal functional shell)
- [ ] Verify extension loads unpacked in Chrome

## Phase 2 - Core Decision Engine

- [ ] Define quality tiers and mapping rules
- [ ] Implement useful resolution calculation
- [ ] Cap by source and display constraints
- [ ] Select nearest lower valid tier
- [ ] Add anti-flapping guard (change threshold + cooldown)

## Phase 3 - Environment Detection

- [ ] Implement viewport + DPR helpers
- [ ] Implement fullscreen detection helper
- [ ] Implement source resolution extraction helper
- [ ] Add visibility and active-player heuristics

## Phase 4 - Reactive Observers

- [ ] Add `ResizeObserver` for player/container changes
- [ ] Add `MutationObserver` for dynamic player insertion
- [ ] Add fullscreen event listeners
- [ ] Add debounced recompute pipeline

## Phase 5 - YouTube Adapter

- [ ] Detect YouTube watch pages and player readiness
- [ ] Read available quality levels from player API
- [ ] Apply best useful quality
- [ ] Re-apply when YouTube overrides
- [ ] Handle SPA route changes and autoplay transitions

## Phase 6 - Universal HTML5 Adapter

- [ ] Detect and attach to generic `<video>` elements
- [ ] Track visible/active players
- [ ] Compute useful tier for each managed player
- [ ] Apply quality where control APIs are exposed
- [ ] Fallback safely when control is unavailable

## Phase 7 - Settings and Persistence

- [ ] Define settings schema and defaults
- [ ] Persist settings via `chrome.storage.sync`
- [ ] Add per-site override model
- [ ] Add feature toggles:
- [ ] YouTube mode on/off
- [ ] Universal mode on/off
- [ ] Disable on mobile sites

## Phase 8 - UI Integration

- [ ] Popup: quick enable/disable and current mode summary
- [ ] Options: min/max resolution + preference mode + toggles
- [ ] Options: per-site override editor (basic)
- [ ] Wire UI to storage and runtime messaging

## Phase 9 - Stability and Validation

- [ ] Validate no quality above source/display caps
- [ ] Validate no rapid quality oscillation
- [ ] Validate recalculation triggers (resize/fullscreen/DPR/zoom/orientation)
- [ ] Test YouTube watch flow and autoplay next video
- [ ] Test generic HTML5 sample sites

