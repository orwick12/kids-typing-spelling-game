# ADR-0003: Rounds, sticker rewards, and local persistence

## Status
Accepted

## Context
The MVP played as an endless shuffled word stream with no beginning or end, which
made it hard to hold a 4–5 year old's attention. We wanted a visible goal, frequent
payoffs, and something that grows over time to bring her back.

## Decision
- Structure play into **rounds of 5 words**, shown as a 5-segment progress bar.
- Completing a round awards **one random emoji sticker** (set of 16) with a "ta-da"
  reveal. Emoji are used so there are no image assets to create or load over `file://`.
- Stickers accumulate on a **collection board** (🏆) — earned in color, unearned locked,
  duplicates shown with a ×count badge.
- Persist the collection and lifetime counters (words, rounds) in **localStorage**
  under a single key (`spellingFun.v2`). No accounts, single device (consistent with ADR-0001).
- Code is split into plain non-module scripts (`words.js`, `storage.js`, `stickers.js`,
  `game.js`) so the game still runs by double-clicking `index.html` (no build, no server).

## Alternatives considered
- One long bar toward a daily goal (finish line feels too far for a preschooler).
- Plain gold stars (no surprise/variety, weaker pull than a collectible set).
- ES modules (blocked by browsers over `file://`; would force running a local server).

## Consequences
- Frequent, tangible rewards that persist across days.
- Collection is per device/browser and shared if two kids use the same device
  (acceptable for now; per-kid profiles could be added later).
- A small amount of new structure (4 files instead of 1), with focused unit and
  integration tests covering the data, persistence, and round/sticker flow.
