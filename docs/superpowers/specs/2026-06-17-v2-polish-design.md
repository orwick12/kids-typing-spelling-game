# Design — Kids Typing + Spelling Game: v2 Polish

**Date:** 2026-06-17
**Status:** Approved (pending spec review)
**Scope:** One cohesive "v2 polish" effort, implemented in a safe order: bugs → code-structure split → engagement features → visual redesign.

## Goal

Make the game more engaging and able to hold a 4–5 year old's attention longer, and make it look professionally designed (clean, modern, kid-friendly) rather than the current rainbow-on-rainbow "MySpace" look — while fixing existing bugs and hunting for new ones.

## Constraints (carried from existing ADRs + this session)

- Browser-only, no accounts, opened by **double-clicking `index.html`** (`file://`).
- Because of `file://`: **no ES modules** (use plain non-module `<script>` tags), and **no CDN-dependent assets** (fonts must work offline).
- Single device, single kid. Local storage allowed (ADR-0001).
- Vanilla JS, no build step.

---

## Section 1 — Bug fixes (stability pass)

Fix the three known bugs plus extras found while reading the code.

| # | Bug | Cause | Fix |
|---|-----|-------|-----|
| 1 | Double-init race | `initGame` registered on both `voiceschanged` and a 1s `setTimeout`; both can fire | `gameStarted` guard so `initGame` runs exactly once |
| 2 | Input during celebration | `checkAnswer` can fire (Enter / GO / voice "go") during the 2.5s celebration, double-advancing | `isLocked` flag; ignore all submits while celebrating/transitioning |
| 3 | Empty submit | Enter with empty box shows "Try again!" | Ignore empty/whitespace submits |
| 4 | Duplicate words | `cat` and `dog` each appear twice | De-duplicate the word list |
| 5 | Voice "go" during celebration | Same root as #2 | Covered by `isLocked` |

**Bug-hunt pass during implementation:** trace every input path (keyboard, GO button, voice commands) against the new round/lock state so nothing fires at the wrong time; verify TTS + speech recognition behavior over `file://`.

---

## Section 2 — Engagement: rounds + stickers (core)

### Round structure
- A round = **5 words**.
- A slim **progress bar** of 5 segments fills one segment per correctly spelled word.
- Completing the 5th word = **round complete**: confetti + **random sticker reveal** ("ta-da!") + a short happy voice line ("You earned a sticker!").
- Next round starts automatically afterward.

### Stickers
- Fixed set of **~16 emoji stickers** (e.g., 🦄 🌈 ⭐ 🍦 🐱 🦋 🌸 🐢 🍓 🚀 🐠 🌟 🧁 🐶 🎈 🦔). Emoji = zero image assets, instant load over `file://`.
- Each completed round reveals **one random sticker**, added to her collection.
- A **sticker board** (opened via a 🏆 button) shows all 16 slots: earned ones in full color, unearned as faint/locked outlines — a visible "collect them all" goal. Duplicates increment a small count badge.

### Persistence (localStorage)
- A small `storage.js` helper saves: stickers earned (with counts), total words completed, total rounds.
- No accounts/profiles — single key, single-device, single-kid. If two kids shared the device they'd share a board (acceptable for now; revisit if per-kid profiles are ever wanted).

---

## Section 3 — Visual redesign (refined soft pastel)

Strategy: **subtraction first**, then polish. Keep Addison's familiar pink/purple world but make it look designed, not decorated.

**Remove:** animated rainbow background, rainbow border, rainbow title text, pulsing GO-button glow, Comic Sans.

**Replace with:**
- **Background:** one soft, calm two-tone pastel (gentle lavender→pink), static (no animation).
- **Font:** clean rounded kid-friendly face via an offline-safe stack (e.g., self-hosted Fredoka/Quicksand, falling back to rounded `system-ui`). No Google Fonts CDN dependency.
- **Card:** white, soft single shadow, rounded corners, generous white space. One consistent accent color (friendly pink/purple) for buttons.
- **Buttons:** chunky, rounded, flat with subtle shadow; calm idle, gentle press animation.
- **Motion discipline:** animation only where it rewards her — word pop-in, success bounce, confetti, sticker reveal. Nothing idle-animating.
- Progress bar and sticker board styled within the same system.

---

## Section 4 — Code structure

Keep vanilla JS, plain non-module `<script>` tags (works over `file://`). Split the monolithic `game.js` into focused files loaded in order:

- `words.js` — word list + definitions (data only)
- `storage.js` — localStorage load/save helpers
- `stickers.js` — sticker set, random pick, board rendering
- `game.js` — game loop, rounds, input handling, TTS, confetti, voice commands

`index.html` gains: the progress bar, a 🏆 sticker-board button, and a board overlay. No build step; still double-click to run.

---

## Section 5 — Testing / verification

- **Manual test checklist** (updating the existing QA's 8 cases): spell a word right/wrong; complete a full 5-word round; confirm sticker reveal + board update + persistence after refresh; confirm no double-advance during celebration; empty submit does nothing; voice commands still work.
- **Run it in the browser** to verify before marking done; diff behavior vs. current version where relevant.
- Update `STATUS.md`; add an ADR covering rounds/stickers/persistence.

---

## Implementation order

1. Bug fixes (stability)
2. Code-structure split (words/storage/stickers/game)
3. Engagement (rounds, progress bar, stickers, board, persistence)
4. Visual redesign

Each step is independently verifiable.
