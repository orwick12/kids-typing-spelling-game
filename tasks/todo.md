# v2 Polish — Implementation Plan

Spec: `docs/superpowers/specs/2026-06-17-v2-polish-design.md`
Order: bugs → structure split → engagement → visual. Each phase verifiable on its own.

---

## Phase 1 — Bug fixes (stability)
- [x] Add `gameStarted` guard so `initGame` runs exactly once (kills double-init race)
- [x] Add `isLocked` flag; ignore Enter / GO / voice "go" while celebrating or transitioning
- [x] Ignore empty/whitespace submits (no false "Try again!")
- [x] De-duplicate the word list (`cat`, `dog` appear twice)
- [x] Bug-hunt pass: trace keyboard + GO + voice paths against lock/round state
- [x] Verify: covered by `tests/game-flow.test.js` (lock + no-double-advance + empty submit)

## Phase 2 — Code-structure split (no behavior change)
- [x] Create `words.js` (word list + definitions, data only)
- [x] Create `storage.js` (localStorage load/save helpers)
- [x] Create `stickers.js` (sticker set, random pick, board rendering)
- [x] Slim `game.js` to game loop / input / TTS / confetti / voice
- [x] Wire plain non-module `<script>` tags in load order in `index.html`
- [x] Verify: syntax checks pass on all 4 files; logic + flow tests green

## Phase 3 — Engagement (rounds + stickers + persistence)
- [x] Round model: 5 words per round; track position in round
- [x] Progress bar UI (5 segments) + styles; fills on each correct word
- [x] Round-complete flow: confetti + random sticker reveal ("ta-da!") + happy voice line
- [x] Sticker set (16 emoji) in `stickers.js`; random pick on round complete
- [x] 🏆 board button + overlay: earned in color, unearned locked, duplicate count badges
- [x] `storage.js`: persist stickers earned (+counts), total words, total rounds
- [x] Verify: `tests/game-flow.test.js` completes a round, awards 1 sticker, persists

## Phase 4 — Visual redesign (refined soft pastel)
- [x] Remove: animated rainbow bg, rainbow border, rainbow title, GO pulse, Comic Sans
- [x] Background: static soft two-tone pastel (lavender→pink)
- [x] Offline-safe rounded font stack (Nunito/Quicksand/Baloo → Trebuchet/Segoe → system-ui)
- [x] Card: white, single soft shadow, rounded, white space; one accent color
- [x] Buttons: chunky rounded flat + subtle shadow + gentle press
- [x] Motion discipline: animate only word pop-in, success bounce, confetti, sticker reveal
- [x] Style progress bar + sticker board to match the system

## Wrap-up
- [x] Automated tests: `tests/logic.test.js` (12) + `tests/game-flow.test.js` (22)
- [x] Update `STATUS.md`
- [x] Add ADR-0003 for rounds/stickers/persistence
- [x] **Human visual check in Chrome** — approved by user (looks good)

---

## Review

**What changed**
- Split the 800-line monolith into `words.js` (data), `storage.js` (persistence),
  `stickers.js` (sticker set + board), and a slimmer `game.js` (loop/input/TTS/confetti/voice).
  Loaded as plain `<script>` tags so it still runs by double-clicking `index.html`.
- **Bugs fixed:** double-init race (`gameStarted` guard), input-during-celebration
  (`isLocked` flag blocks Enter/GO/voice), empty-submit no-op, and de-duplicated word list.
- **Engagement:** 5-word rounds with a 5-segment progress bar; finishing a round awards a
  random emoji sticker with a "ta-da" reveal; a 🏆 board shows the growing collection
  (earned in color, unearned locked, ×count badges). All saved to localStorage.
- **Look:** removed all the rainbow/animated/Comic-Sans noise; replaced with a calm
  refined-pastel system (static lavender→pink bg, white card, one orchid accent,
  rounded offline-safe fonts, motion only on rewards).

**How it was verified**
- `node --check` on all four JS files — clean.
- `node tests/logic.test.js` — 12/12 (dedup, storage round-trip + corrupt-data fallback,
  sticker pick, board render).
- `node tests/game-flow.test.js` — 22/22 (init guard, empty-submit, per-word lock +
  no double-advance, round completes, 1 sticker awarded, totals + persistence).

**Not automatable here**
- The actual visual appearance and the sticker-reveal/board animations need a human
  glance in Chrome. Everything functional is covered by tests.

**Possible follow-ups (not in scope)**
- Per-kid profiles if the device is ever shared.
- A "you've collected them all!" celebration when the board is full.
