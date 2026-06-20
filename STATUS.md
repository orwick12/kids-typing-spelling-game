# Status — Kids Typing + Spelling Game

## Current milestone
Letter Piano — 3rd hub game (built, tests green, pending human visual check)

## What's done
- Repo + GitHub Project board created
- Target age (4-5) and core loop defined (ADR-0002)
- MVP prototype built (index.html, style.css, game.js)
- QA verification complete (all 8 test cases pass)
- Word list (~280 words, de-duplicated) with kid-friendly definitions
- Added GO! button (no more "Press Enter" confusion)
- Added next-letter voice hints (speaks "Next letter is X" after each correct keystroke)
- **v2 Polish (2026-06-17):**
  - Code split into focused files: words.js / storage.js / stickers.js / game.js
    (plain scripts — still runs by double-clicking index.html)
  - Fixed all 3 known bugs (double-init, input-during-celebration, empty submit)
    + de-duplicated the word list
  - Rounds of 5 words with a 5-segment progress bar
  - Random emoji sticker reward per round + 🏆 collection board (ADR-0003)
  - localStorage persistence (stickers + lifetime word/round counts)
  - Visual redesign: refined soft-pastel theme (removed the rainbow/Comic-Sans noise)
  - Automated tests: tests/logic.test.js (12) + tests/game-flow.test.js (22), all green
- **Game Hub + Balloon Pop (2026-06-19):**
  - Turned the single game into a multi-page hub. New `index.html` is a home page
    with two voice-speaking tiles (🔤 Spelling / 🎈 Balloon Pop); each game has a 🏠 button.
  - The spelling game moved to `spelling.html` / `spelling.js` (was index.html / game.js).
  - Extracted a shared engine (no behavior change): `tts.js` (speak/voice),
    `confetti.js` (celebration + point-bursts), `board.js` (sticker board), `sounds.js`
    (synthesized WebAudio pop — no asset files).
  - **Balloon Pop**: balloons drift up with letters; press the matching key (or tap) to
    pop — pop sound + spoken letter + confetti puff. No clock, no failure; missed balloons
    float away. Round = 10 pops → shared sticker. Speed picker 🐢/🐇/🚀 defaults to Slow,
    persisted. Pure logic in `balloon-logic.js`.
  - Storage extended with `totalPops` + `speed`; old saves migrate cleanly.
  - Automated tests: logic.test.js (13) + game-flow.test.js (22) + balloon-logic.test.js (12)
    + balloon-flow.test.js (19) = 66 checks, all green.
- **Letter Piano (2026-06-19):**
  - Third game in the hub (🎹 tile added to the home page). Born from playtesting:
    she liked Balloon Pop ≫ the typing game, so this keeps the arcade letter-finding but
    rewards her with making a real song.
  - `piano.html` + `piano.js`: a 7-key piano labeled with note-letters C–B. Press the
    matching letter key (or tap) to play a note. Song menu (⭐ Twinkle / 🐑 Mary /
    🚜 Old MacDonald / 🐶 BINGO) + 🎹 Free Play.
  - Song mode: the next key glows + bounces; the correct key advances the tune (confetti
    puff + progress pip), any other key still sounds (no failure). Finishing a song → shared
    sticker. Free play → a sticker every 25 notes.
  - Notes are **synthesized** in WebAudio (`sounds.js` `playNote` + frequency table in
    `piano-logic.js`) — still zero audio files. Pure logic/data in `piano-logic.js` / `songs.js`.
  - Storage gained `totalNotes`; old saves migrate cleanly.
  - Automated tests now total **86 checks** (added piano-logic 9 + piano-flow 11), all green.

## In progress
- Human visual/audio check in Chrome (all four pages), then user testing with daughter

## Risks / unknowns
- Device target (desktop keyboard vs tablet)
- Audio: TTS quality varies by browser (Chrome recommended)

## Known bugs
- None outstanding (the 3 prior known bugs are fixed and covered by tests)

## UX updates applied
- Big GO! button (no reading required)
- 5-word rounds with progress bar + collectible sticker board
- Calm, modern refined-pastel theme (one accent color, motion only on rewards)

## Decisions made
- ADR-0001: Browser-only, no accounts, local storage
- ADR-0002: Target age 4-5, hear-see-type core loop

## Next 3 priorities
1) Test with daughter, gather feedback
2) Iterate based on what we learn
3) Add categories/tiers if she masters current words

---

## Handoff

**Next step**: Human testing (not an agent)

Open `index.html` in Chrome and test with your daughter. Observe:
- Does she understand what to do?
- Does she know where the Enter key is?
- Is the celebration satisfying?
- Does TTS pronounce words clearly?
- How long does she stay engaged?

**After testing, bring feedback to one of these agents**:

| Feedback type | Agent | Example prompt |
|---------------|-------|----------------|
| UI/visual tweaks | `ux-ui` | "Make the input box bigger, add a visual Enter key hint" |
| More/different words | `content-builder` | "Add 20 more words including her name and favorite animals" |
| Game mechanics changes | `game-designer` | "Add a progress bar, make celebration longer" |
| Learning progression | `learning-designer` | "Add difficulty levels, track mastery" |
| Technical/architecture | `tech-architect` | "Add offline support, restructure code" |
| Bug fixes | `qa` | "Fix the double-init race condition" |
