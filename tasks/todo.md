# Letter Piano (music game) — Implementation Plan

Spec: `docs/superpowers/specs/2026-06-19-letter-piano-game-design.md`
Order: extend shared sound/storage → pure logic + song data → page/UI → tests/wrap-up.
Each phase independently verifiable. Flat files, plain `<script>` tags, `file://`-safe.

> Previous efforts (v2 Polish, Game Hub + Balloon Pop) are complete — see git history / STATUS.md.

---

## Phase 0 — Safety net first
- [x] Run all suites for a green baseline (logic, game-flow, balloon-logic, balloon-flow)

## Phase 1 — Shared sound + storage
- [x] `sounds.js`: add `NOTE_FREQUENCIES` (C4–B4) + `playNote(note)` — two slightly-detuned
      oscillators through a soft attack/decay envelope; lazy autoplay-safe AudioContext; keep `playPop`
- [x] `storage.js`: add `totalNotes: 0` to `defaultState()` (completed songs reuse `totalRounds`)
- [x] Update the `default state shape` + migration tests in `tests/logic.test.js` for the new field
- [x] Verify: `node --check sounds.js storage.js`; `node tests/logic.test.js` green

## Phase 2 — Song data + pure logic
- [x] `songs.js` (pure data): SONGS = [{ id, name, emoji, notes:[...] }] for Twinkle, Mary,
      Old MacDonald, BINGO — every note within the 7 valid keys (C D E F G A B); `module.exports` hook
- [x] `piano-logic.js` (pure): `noteFreq(note)`; song-progress state (`createSong(notes)`,
      `pressKey(songState, note)` → {advanced, complete}); free-play milestone counter (every 25);
      `VALID_KEYS`; `module.exports` hook
- [x] Verify: `node --check`; quick inline sanity (correct key advances, wrong key doesn't)

## Phase 3 — Piano page + game loop
- [x] `piano.html`: song-menu view (emoji tiles incl. 🎹 Free Play) + piano view (7 keys,
      progress pips, 🔙 back), 🏠 Home + 🏆 board corners, sticker-reveal + board overlays,
      confetti canvas; load order per spec
- [x] `piano.js`: menu wiring (speak names, select song / free play); render 7 keys with letters;
      input (keydown + tap) → `playNote` always; in song mode advance on correct key (glow next,
      confetti puff, pips), wrong key sounds but no advance; song-complete → confetti + cheer +
      shared sticker + loop; free-play → `totalNotes`++ and sticker every 25
- [x] `style.css`: piano keys, glow/bounce keyframe, song-menu tiles, progress pips
- [x] `index.html`: add 🎹 Piano tile (→ `piano.html`) with spoken name
- [x] Verify: `node --check piano.js`

## Phase 4 — Tests + wrap-up
- [x] `tests/piano-logic.test.js`: note→freq correct + ascending C→B; correct key advances,
      others don't; song completes at last note; free-play milestone every 25; song-data integrity
      (notes within valid keys, non-empty)
- [x] `tests/piano-flow.test.js`: load real piano scripts in a stubbed vm sandbox; play Twinkle's
      full note sequence → completes, one sticker, `totalNotes` incremented, persists, no throw;
      wrong key plays but doesn't advance
- [x] Storage migration test (old save → `totalNotes` default, shared stickers intact)
- [x] Re-run ALL suites green
- [x] Update `STATUS.md`
- [ ] **Human check in Chrome** — note quality, glow guidance, song emerges when played fast _(human)_

---

## Review

**What changed**
- **Third hub game: Letter Piano.** New `piano.html` + `piano.js`, with a 🎹 tile added to
  the home page. A 7-key piano labeled with note-letters C–B; press the matching letter key
  (or tap) to play a note.
- **Song mode** (guided): the next key glows + bounces; the correct key advances the tune
  (confetti puff on the key + a progress pip), while any other key still sounds but doesn't
  advance — no failure. Finishing a song → full-screen confetti + spoken cheer + a shared
  sticker, then it loops the song. Launch songs: Twinkle, Mary Had a Little Lamb,
  Old MacDonald, BINGO (simplified, in-octave arrangements).
- **Free Play**: every key just makes a note; a sticker every 25 notes keeps the shared
  reward flowing.
- **Notes are synthesized** in WebAudio: `sounds.js` gained `playNote()`; the pitch table +
  `noteFreq()` live in the pure `piano-logic.js` (single source of truth, testable). Still
  zero audio files.
- **Pure logic/data split:** `piano-logic.js` (note→pitch, song-progress, free-play
  milestone) and `songs.js` (song data) — both Node-testable.
- **Storage** gained `totalNotes`; completed songs / free-play milestones reuse `totalRounds`.
  Old saves migrate cleanly (covered by a test).

**How it was verified**
- `node --check` on all 13 JS files — clean.
- All six suites green: logic (13), game-flow (22), balloon-logic (12), balloon-flow (19),
  piano-logic (9), piano-flow (11) = **86 checks**. `piano-flow` loads the real page scripts
  in a stubbed-browser vm sandbox (DOM/canvas/WebAudio/speech/rAF) and plays a full song —
  proving it wires up, a wrong key sounds-but-doesn't-advance, and finishing awards exactly
  one shared sticker + persists, without throwing.
- Existing games' tests stayed green through the shared `sounds.js`/`storage.js` changes.

**Not automatable here (human check pending)**
- How the synthesized notes *sound* in Chrome, the glow guidance, and whether the tune is
  recognizable when she plays the keys quickly.

**Possible follow-ups (not in scope)**
- More songs; a "play it back for me" demo button; recording her free-play tunes.
