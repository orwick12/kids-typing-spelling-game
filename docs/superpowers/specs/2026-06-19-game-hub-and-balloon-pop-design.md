# Design — Game Hub + Balloon Pop

**Date:** 2026-06-19
**Status:** Approved (pending spec review)
**Scope:** Turn the single-game app into a small game hub with a home page, and add a second game ("Balloon Pop") that reuses the existing engine. One cohesive effort, implemented in a safe order: extract shared engine (no behavior change) → home page → Balloon Pop → tests.

## Goal

Let the child pick between games from a simple, readable-by-a-4-5-year-old home page, and add **Balloon Pop** — a no-failure, fast-letter-finding arcade mode that trains keyboard letter location as a change of pace from spelling. Both games share one reward (sticker) collection.

## Constraints (carried from existing ADRs + this session)

- Browser-only, no accounts, opened by **double-clicking an HTML file** (`file://`).
- Because of `file://`: **no ES modules** (plain non-module `<script>` tags), **no CDN/asset dependencies** (no audio/image files — sounds are synthesized, rewards are emoji).
- Single device, single kid. localStorage allowed (ADR-0001).
- Vanilla JS, no build step.
- **Flat file layout** — every file in the project root, every `<script src>` is a bare filename (no subfolders), for the simplest possible `file://` experience.
- **No regression** to the existing spelling game: after the engine extraction it must play identically, proven by re-running its existing tests.

---

## Section 1 — Architecture (multi-page + shared engine)

Approach chosen: **multi-page**. Each game is its own HTML page with its own game script; shared behavior is extracted into small flat files both pages load. This fully isolates each game's globals/DOM (no collisions), keeps the working spelling game low-risk, and stays `file://`-friendly (Home navigation is just a link; browser Back works).

### File layout (all in project root)

| File | Role | Status |
|------|------|--------|
| `index.html` | Home page / launcher (two game tiles) | NEW |
| `spelling.html` | The current spelling game page | renamed from `index.html` |
| `balloon.html` | Balloon Pop page | NEW |
| `spelling.js` | Spelling round/word/input logic | what remains of `game.js` |
| `balloon.js` | Balloon Pop game loop | NEW |
| `tts.js` | `getBestVoice` / `speak` / voices handling | extracted from `game.js` |
| `confetti.js` | Confetti particle system + launch/animate | extracted from `game.js` |
| `sounds.js` | WebAudio "pop" sound (synthesized) | NEW |
| `board.js` | Wire up the 🏆 sticker-board overlay on a page | NEW |
| `storage.js` | Persistence (lifetime counts + stickers + settings) | extended |
| `stickers.js` | Sticker set + board render | unchanged |
| `words.js` | Spelling word list + definitions | unchanged |
| `style.css` | Shared styles + per-game sections | extended |

### Script load order per page (data/helpers before game loop)
- **index.html:** `storage.js`, `stickers.js`, `tts.js`, `board.js`, then a small **inline `<script>`** in the page for tile voice + navigation (home page is tiny — no separate file).
- **spelling.html:** `words.js`, `storage.js`, `stickers.js`, `tts.js`, `confetti.js`, `board.js`, `spelling.js`.
- **balloon.html:** `storage.js`, `stickers.js`, `tts.js`, `confetti.js`, `sounds.js`, `board.js`, `balloon.js`.

---

## Section 2 — Home page (`index.html`)

A calm landing screen in the existing soft-pastel theme.

- Big title ("Pick a Game!"), **spoken aloud on load** via `tts.js` (she can't read yet).
- **Two large tiles**, side by side, stacking vertically on narrow screens:
  - 🔤 **Spelling** → navigates to `spelling.html`
  - 🎈 **Balloon Pop** → navigates to `balloon.html`
  - Each tile is a large emoji + label and **speaks its name on hover/focus/tap** before navigating, so she can hear the choice.
- 🏆 sticker-board button in the corner (via `board.js`) so the shared collection is viewable from the menu.
- No text she must read — everything is emoji + voice.

---

## Section 3 — Balloon Pop gameplay (`balloon.html` + `balloon.js`)

### The scene
- Full-screen pastel sky on a `<canvas>` (same rendering approach as confetti — smooth with many moving objects).
- Each balloon = a colored balloon shape + string, with one **uppercase letter** (A–Z) drawn on it (uppercase matches the physical keys she hunts for).
- Balloons spawn at the bottom and **drift upward** with slight horizontal sway.

### Spawning
- Target ~4–6 balloons on screen at once. When one pops or floats off the top, a new one spawns after a short delay (never empty, never swarmed).
- **No two balloons show the same letter simultaneously**, so any keypress maps to exactly one balloon.

### Controls / popping
- Press a letter key → if a balloon with that letter is on screen, it **pops**: a small confetti puff at the balloon's position (`confetti.js`), the **pop sound** (`sounds.js`), and the voice says the letter ("B!") — short and interruptible so rapid popping never lags (uses `speechSynthesis.cancel()` before each, like the existing `speak()`).
- Key with **no matching balloon** → harmless no-op (no error sound, no penalty, no "wrong").
- Balloon drifting off the top → floats away, **no penalty**.
- **Tap/click** a balloon also pops it (tablet support, not keyboard-only).
- Safety net: if two balloons ever share a letter, the highest one pops.

### Speed control (anti-overwhelm)
- Three big emoji buttons on the balloon screen: 🐢 **Slow** / 🐇 **Medium** / 🚀 **Fast**.
- **Defaults to Slow.** Selection saved to localStorage (`speed`) and persists across sessions.
- Each balloon's rise speed = chosen level's base speed × **±15% jitter** (lively but never exceeding the level).
- Changing speed affects newly spawned balloons immediately; balloons already on screen finish their current drift (no jarring jump).

### Round & reward
- Round = **pop 10 balloons**. A progress indicator fills as she pops (matching the spelling game's progress-bar style, scaled to 10).
- On the 10th pop: big confetti celebration, "Wonderful! You earned a sticker!", a sticker drawn from the **shared** collection (`randomSticker` / `addSticker`), lifetime counters update, state saved. A fresh round starts automatically. **No clock, ever.**
- Corner buttons: 🏠 Home (→ `index.html`) and 🏆 board (via `board.js`), same placement as the spelling game.

---

## Section 4 — Shared engine, storage & testing

### Engine extraction (behavior-preserving)
- Move `getBestVoice` / `speak` / `voiceschanged` handling into `tts.js`.
- Move the confetti particle system into `confetti.js`. Add an overload to launch a burst **at a given x/y** (for balloon pops) while keeping the existing full-screen celebration launch.
- `spelling.js` calls these shared functions instead of its own copies. The spelling game must play **identically** — re-run its existing tests as the regression guard.

### Storage (`storage.js`)
- Current state: `{ stickers, totalWords, totalRounds }`.
- Extend `defaultState()` with:
  - `totalPops` — lifetime balloons popped.
  - `speed` — Balloon Pop speed level (default `"slow"`).
- Stickers remain **one shared array**; both games call the same `addSticker`. Existing `loadState()` already merges onto defaults, so older saves without the new fields load cleanly (no data loss).

### Pop sound (`sounds.js`)
- Short synthesized "pop" via WebAudio (a quick descending blip) — **zero audio files**.
- AudioContext created lazily on first user interaction to satisfy browser autoplay rules.

### Testing
- **Keep + re-run** existing spelling tests (`tests/logic.test.js`, `tests/game-flow.test.js`) — regression guard for the extraction.
- **New `tests/balloon-logic.test.js`** covering pure logic (canvas visuals excluded — that's the in-Chrome human check):
  - Round completes at exactly 10 pops and awards one sticker.
  - A keypress pops the balloon with the matching letter.
  - A no-match keypress is a harmless no-op (no state change).
  - No two balloons share a letter at once.
  - Speed level maps to the correct base speed; jitter stays within ±15%.
  - A balloon past the top edge is removed with no penalty / no pop count.
- To keep balloon logic testable, separate **pure logic** (spawn letter selection, pop resolution, round/score state, speed mapping) from **rendering/animation** (canvas draw, rAF loop) — the logic module exports via the same `module.exports` Node-test hook pattern used by `storage.js`/`stickers.js`.

---

## Out of scope (YAGNI)
- Auto-ramping difficulty (rejected — can frustrate a 4-5yo).
- Separate per-game sticker boards (one shared board chosen).
- "Pop the called letter" / ABC-order modes (open "pop any letter" chosen).
- A turtle-only "easiest" mode below Slow — possible later if Slow is still too fast.

## Risks / unknowns
- Rapid popping + TTS: mitigated by short, interruptible utterances; verify feel in Chrome.
- Canvas performance with balloons + confetti puffs together — should be fine at ~4–6 balloons; confirm in the human check.
- Tap accuracy on a tablet vs. keyboard target device (carried from existing device-target unknown).
