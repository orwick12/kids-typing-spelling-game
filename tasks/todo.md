# Game Hub + Balloon Pop — Implementation Plan

Spec: `docs/superpowers/specs/2026-06-19-game-hub-and-balloon-pop-design.md`
Order: extract shared engine (no behavior change) → home page → Balloon Pop → tests/wrap-up.
Each phase is independently verifiable. Flat file layout, plain `<script>` tags, `file://`-safe.

> Previous effort (v2 Polish) is complete — see git history and `STATUS.md`.

---

## Phase 0 — Safety net first
- [x] Run existing tests to capture a green baseline (`node tests/logic.test.js`, `node tests/game-flow.test.js`)
- [ ] Confirm spelling game opens and plays in Chrome before any changes _(human)_

## Phase 1 — Extract shared engine (NO behavior change)
- [x] Create `tts.js`: move `getBestVoice` / `speak` / `voiceschanged` handling out of `game.js`
- [x] Create `confetti.js`: move `ConfettiParticle` + `launchConfetti`/`animateConfetti`; add a burst-at-(x,y) launch while keeping the full-screen celebration launch
- [x] Rename `game.js` → `spelling.js`; have it call the shared `tts.js`/`confetti.js` (delete its in-file copies)
- [x] Rename `index.html` → `spelling.html`; update `<script>` load order: `words, storage, stickers, tts, confetti, board, spelling`
- [x] Verify: `node --check` on all JS; re-run both test suites — must stay green (regression guard)
- [ ] Verify: spelling game in Chrome plays **identically** (TTS, confetti, rounds, board) _(human)_

## Phase 2 — Shared storage + board + sound helpers
- [x] `storage.js`: extend `defaultState()` with `totalPops: 0` and `speed: "slow"` (loadState already merges onto defaults → old saves load clean)
- [x] Create `board.js`: helper to wire the 🏆 board overlay (button + open/close + render) on any page, reusing `stickers.js`
- [x] Refactor `spelling.js` to use `board.js` for its board wiring (de-dup, proves the helper)
- [x] Create `sounds.js`: synthesized WebAudio "pop" (descending blip), AudioContext created lazily on first interaction (autoplay-safe), no asset files
- [x] Verify: `node --check`; storage migration test (old-shape save loads with new defaults). Board-in-Chrome part: _(human)_

## Phase 3 — Home page (`index.html`)
- [x] New `index.html`: title + two large tiles (🔤 Spelling → `spelling.html`, 🎈 Balloon Pop → `balloon.html`)
- [x] Tiles speak their name on hover/focus/tap (via `tts.js`); title spoken on load
- [x] 🏆 board button in corner (via `board.js`) — shared collection viewable from menu
- [x] Inline `<script>` for tile voice + navigation; load `storage, stickers, tts, board`
- [x] Styles: tiles in `style.css`, matching soft-pastel theme, responsive (side-by-side → stacked)
- [ ] Verify: home page opens in Chrome, both tiles navigate, board opens, voice works _(human)_

## Phase 4 — Balloon Pop logic (pure, testable)
- [x] New `balloon-logic.js` (pure, Node-testable via `module.exports` hook): spawn-letter selection (no duplicate letters on screen), pop resolution by key, round/score state (10 pops), speed-level → base-speed mapping
- [x] Off-screen removal: balloon past top edge removed, no penalty, not counted as a pop
- [x] No-match keypress = harmless no-op (no state change)
- [x] Speed jitter helper: base × (1 ± 0.15)

## Phase 5 — Balloon Pop game (`balloon.html` + `balloon.js`)
- [x] `balloon.html`: full-screen `<canvas>`, 🐢/🐇/🚀 speed buttons, progress indicator (scaled to 10), 🏠 Home + 🏆 corner buttons; load `storage, stickers, tts, confetti, sounds, board, balloon-logic, balloon`
- [x] `balloon.js` render/loop: draw balloons (shape + string + uppercase letter) on canvas, rAF drift upward + slight sway, spawn to keep ~4–6 on screen
- [x] Keydown → pop matching balloon: confetti puff at its (x,y) + pop sound + short interruptible spoken letter ("B!")
- [x] Tap/click a balloon → pop (tablet support)
- [x] Speed picker: default Slow, persists to `storage.speed`, applies to newly spawned balloons (on-screen ones finish their drift)
- [x] Round complete at 10 pops: big confetti + "You earned a sticker!" + shared `randomSticker`/`addSticker` + update `totalPops`/`totalRounds` + save; auto-start next round (no clock)
- [x] 🏠 → `index.html`; 🏆 board via `board.js`
- [ ] Verify in Chrome: popping, no-failure on miss/float-away, speed levels feel right, sticker awards, no TTS lag on rapid popping _(human)_

## Phase 6 — Tests + wrap-up
- [x] New `tests/balloon-logic.test.js`: round at exactly 10 pops awards 1 sticker; key pops matching balloon; no-match = no-op; no duplicate letters on screen; speed→base-speed map; jitter within ±15%; off-screen removal no penalty
- [x] Storage test: old-shape save migrates (gets `totalPops`/`speed` defaults), stickers stay shared
- [x] Re-run ALL suites green (logic, game-flow, balloon-logic)
- [x] Update `STATUS.md` (new milestone: hub + Balloon Pop)
- [x] Consider ADR for the multi-page hub structure (optional, if it's a real architectural decision)
- [ ] **Human check in Chrome** across all three pages with your daughter _(human)_

---

## Review

**What changed**
- **Multi-page hub.** `index.html` is now a home page with two voice-speaking tiles
  (🔤 Spelling / 🎈 Balloon Pop). The spelling game moved to `spelling.html` + `spelling.js`
  (renamed from `index.html` / `game.js` via `git mv` to keep history). Each game has a 🏠 button.
- **Shared engine extracted (no behavior change):** `tts.js` (speak/voice), `confetti.js`
  (full-screen celebration + new point-burst `launchBurst`), `board.js` (sticker-board overlay,
  now used by both spelling and the home page), `sounds.js` (synthesized WebAudio "pop" — no
  asset files). `spelling.js` calls these instead of its own copies.
- **Balloon Pop** (`balloon.html` + `balloon.js`, pure logic in `balloon-logic.js`): balloons
  drift up with uppercase letters; matching key or tap pops them (pop sound + spoken letter +
  confetti puff). No clock, no failure — missed balloons float away. Round = 10 pops → one
  shared sticker. Speed picker 🐢/🐇/🚀 defaults to Slow and persists; speeds carry a ±15% jitter.
- **Storage** gained `totalPops` + `speed`; `loadState` already merges onto defaults so existing
  v2 saves migrate with no data loss (covered by a test).

**How it was verified**
- `node --check` on all 10 JS files — clean.
- All four suites green: `logic` (13), `game-flow` (22), `balloon-logic` (12), `balloon-flow` (19)
  = **66 checks**. The two `*-flow` tests load the real page scripts in a stubbed-browser vm
  sandbox and drive a full round, proving `spelling.js`/`balloon.js` wire up and complete a
  round without throwing.
- Engine extraction is regression-guarded: the pre-existing spelling tests stayed green after
  the refactor.

**Not automatable here (human check pending)**
- Visual appearance + feel in Chrome across all three pages: tile navigation/voice, balloon
  rendering/sway, pop feel, no TTS lag on rapid popping, speed levels, sticker reveal.

**Possible follow-ups (not in scope)**
- A turtle-only "easiest" mode below Slow if Slow is still too fast.
- "You collected them all!" celebration when the shared board is full.
- An ADR documenting the multi-page hub structure.
