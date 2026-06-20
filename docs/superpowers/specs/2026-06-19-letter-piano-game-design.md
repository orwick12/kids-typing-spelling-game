# Design — Letter Piano (music game, 3rd hub game)

**Date:** 2026-06-19
**Status:** Approved (pending spec review)
**Scope:** Add a third game to the hub: a letter-labeled piano that plays well-known
kids' songs as the child finds the right letter keys, plus a free-play mode. One
cohesive effort: extend the shared sound engine → pure logic + song data → page/UI → tests.

## Goal

Give the child a music game that **sneakily trains fast letter-finding** (the thing she
loved in Balloon Pop, far more than the typing game) but rewards her with **making a real
song**. The on-screen piano keys are labeled with the musical note-letters; she presses
the matching letter key (or taps) to sound each note. A guided mode lights the next key so
she can play a recognizable tune; pressing the keys quickly makes the melody emerge.

## Constraints (carried from the project)

- Browser-only, no accounts, **double-click an HTML file** (`file://`).
- No ES modules, **no CDN/asset dependencies** — notes are **synthesized** (WebAudio), not
  recorded samples; rewards are emoji.
- Vanilla JS, no build step. **Flat file layout** (every file in root, bare `src=` names).
- Plain non-module `<script>` tags. Its own page in the multi-page hub.
- Fits the established kid pattern: **no reading required** (emoji + voice), **no failure
  state**, single key/tap input, instant juicy feedback, reuse the existing engine.

---

## Section 1 — The piano & letters

- A row of **7 white keys** labeled with the real musical note-letters **C D E F G A B**
  (one octave, C4–B4).
- She plays a note by pressing that **physical letter key** or **tapping** the on-screen key
  (tablet support). **Every key always plays its note** — free exploration always sounds nice.
- Using real note names makes it a genuine little piano, and hunting for C/F/B on the
  keyboard is the same letter-finding skill as Balloon Pop.
- These 7 notes cover the launch songs (Twinkle Twinkle, Mary Had a Little Lamb,
  Old MacDonald, BINGO), all arranged within the C–B octave.

---

## Section 2 — Song mode (guided play)

Core mechanic (chosen): **any key sounds; only the correct key advances.**

- She picks a song; the piano shows with the **first correct key glowing + gently bouncing**.
- She presses a key → it plays that note. If it's the **glowing (correct) one**: a small
  **confetti puff** on the key, the progress indicator ticks forward, and the **next** key
  starts glowing. If it's any other key: it still plays its note (musical, exploratory) but
  the song does not advance — **no error, no penalty**; the correct key keeps glowing.
- Self-paced: pressing the right keys quickly runs the notes together so the **recognizable
  tune emerges** ("play them fast and it makes the song"). Slow is equally fine.
- **Progress** = a row of pips (one per note, grouped if a song is long) so she sees the
  song filling up.
- **Song complete**: full-screen confetti, the voice cheers (e.g. "You played Twinkle
  Twinkle!"), and she earns **one sticker** into the shared 🏆 board. It then gently loops
  (offers to play again) and a 🔙 button returns to the song menu.

Reuses `confetti.js`, `tts.js`, the sticker board (`board.js`) and the sticker-reveal overlay.

---

## Section 3 — Menu, Free Play & rewards

- **Song menu** (the piano page's landing view): emoji tiles for each song
  (⭐ Twinkle, 🐑 Mary Had a Little Lamb, 🚜 Old MacDonald, 🐶 BINGO) plus a 🎹 **Free Play**
  tile. Each **speaks its name** on hover/focus/tap (no reading). 🏠 Home and 🏆 board in the
  corners, matching the other games.
- Selecting a song → piano view with that song loaded. A 🔙 button returns to the menu.
- **Free Play**: same piano, no glowing guide — every key just makes its note. Pure noodling.
  To keep the shared reward flowing, she earns a sticker every **25 notes** played (a gentle
  counter; no failure, no clock).
- **Rewards**: one sticker per completed song; one sticker per 25-note free-play milestone.
  All into the **shared** collection (`stickers.js` / `storage.js`).

---

## Section 4 — Architecture, sound & testing

### New flat files
| File | Role |
|------|------|
| `piano.html` | Piano page: song menu + piano view, corner buttons, overlays |
| `piano.js` | Page wiring: menu, render, input (key + tap), glow/advance, rewards |
| `songs.js` | Pure data: song list (name, emoji, note sequence) |
| `piano-logic.js` | Pure logic: note→frequency, song-progress state, free-play milestone |

### Changed files
- `sounds.js`: add `playNote(note)` — synthesize a pleasant tone at the note's pitch
  (a couple of slightly-detuned oscillators + a soft attack/decay envelope). `playPop`
  stays. A small `NOTE_FREQUENCIES` table (C4–B4) maps note name → Hz.
- `storage.js`: add `totalNotes` (lifetime notes played). Completed songs + free-play
  milestones reuse `totalRounds`. `loadState` already merges onto defaults, so older saves
  migrate with no data loss.
- `index.html`: add a 🎹 **Piano** tile (→ `piano.html`).
- `style.css`: piano keys, glow/bounce animation, song-menu tiles, progress pips.

### Script load order (piano.html)
`storage.js`, `stickers.js`, `tts.js`, `confetti.js`, `sounds.js`, `board.js`,
`songs.js`, `piano-logic.js`, `piano.js`.

### Note synthesis (`sounds.js`)
- `NOTE_FREQUENCIES`: { C:261.63, D:293.66, E:329.63, F:349.23, G:392.00, A:440.00, B:493.88 }.
- `playNote(note)`: lazily-created `AudioContext` (autoplay-safe, same as `playPop`); two
  oscillators (e.g. sine + triangle, slight detune) through a gain envelope (fast attack,
  gentle decay ~0.5s) for a mellow, kid-friendly tone. No asset files.

### Separation for testability
Pure, DOM-free logic in `piano-logic.js` and data in `songs.js` (Node-testable via the
`module.exports` hook, like `storage.js`/`balloon-logic.js`). `piano.js` handles only
rendering/animation/input and calls into the pure helpers.

### Testing
- `tests/piano-logic.test.js`: note→frequency mapping correct and ascending C→B; correct
  key advances song progress while any other key does not; song completes at its last note;
  free-play milestone fires exactly every 25 notes; song data integrity (every song's notes
  are within the 7 valid keys; non-empty).
- `tests/piano-flow.test.js`: load the real piano page scripts in a stubbed-browser vm
  sandbox (DOM, canvas, WebAudio, Web Speech, rAF); play a full short song (Twinkle) by
  pressing its note sequence; assert it completes, earns exactly one sticker, increments
  `totalNotes`, and persists — all without throwing. Also assert a wrong key plays but does
  not advance.
- Storage migration test: an old-shape save loads with `totalNotes` defaulted and shared
  stickers intact.

---

## Out of scope (YAGNI)
- Recorded piano samples / external audio libraries (synthesis only).
- Rhythm/timing scoring or a "wrong note" penalty (against no-failure).
- Falling-note (Guitar-Hero) cue and spoken next-letter cue (chose glow + bounce).
- Recording/saving her own free-play compositions.
- Black keys / multiple octaves (7 white keys cover the launch songs).

## Risks / unknowns
- WebAudio tone quality varies a little by browser; verify it sounds pleasant in Chrome.
- Rapid key presses overlapping notes — envelopes are short and each note is independent, so
  overlap should sound fine; confirm in the human check.
- Glow/bounce visibility on a tablet vs desktop (carried device-target unknown).
