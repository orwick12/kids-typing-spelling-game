---
name: verify
description: Run the kids letter-game hub the way a real user (a 4-5 year old, with a parent nearby) would, to confirm a change actually works in the browser and not just in tests. Use after changing any game, the home page, or the shared engine (tts.js, confetti.js, board.js, sounds.js, storage.js), and before calling such a change done.
---

# Verify: play the games like a real user

There is no server and no build. A real user double-clicks `index.html`, which opens over
`file://`, picks one of three games, and plays with the keyboard (or taps on a tablet).
Verification goes in three layers. Do every layer you can and report which ones you could not do.

## Layer 1: the gate (always, any machine)

```bash
bash scripts/check.sh      # installs node/make if missing, then `make check`
```

This syntax-checks every script and runs all six suites. The three `*-flow.test.js` suites load
the **real page scripts** in a stubbed-browser Node `vm` sandbox and drive one full round of each
game (correct input, wrong input, sticker earned, saved to storage). It proves wiring, not
rendering: the DOM, canvas, audio and speech are stubs.

## Layer 2: a real browser (needs a browser tool)

Load whichever browser skill this session has before using its tools: `claude-in-chrome`
(or `anthropic-skills:chrome-browser`) or `anthropic-skills:built-in-browser`. If none is available,
say so and skip to Layer 3. Do not install a browser or Playwright just to do this.

Open `file://<absolute repo path>/index.html` (not a localhost server: `file://` is how a user
runs it, and an ES module or `fetch()` that works on a server breaks there). On every page,
read the console. **Any console error is a failure.**

1. **Home** (`index.html`): three tiles (🔤 Spelling, 🎈 Balloon Pop, 🎹 Letter Piano) and a 🏆
   button. Click 🏆: the sticker board opens, "Done" closes it.
2. **Spelling** (`spelling.html`): a word shows in `#target-word`. Type it into `#word-input` and
   press Enter (or click GO!). Expect a celebration and the next word. Type a wrong word: you see a
   gentle "try again" and **no progress lost**. Spell 5 correctly: a sticker reveal appears.
3. **Balloon Pop** (`balloon.html`): pick a speed, then type letters you see on balloons. A
   matching letter pops one, and a non-matching letter does nothing. Clicking a balloon pops it too.
   Fill the progress row: a sticker reveal appears.
4. **Letter Piano** (`piano.html`): the menu shows a tile per song plus free play. In a song, the
   key to press glows. Press it (keys C to B, or click) and the glow moves on. A wrong key still
   sounds but does not advance. Finish the song: a sticker reveal appears. 🔙 returns to the menu.
5. Click 🏠 from a game: you are back on home and the 🏆 board shows the stickers you just earned
   (localStorage survived navigation).

Check the rule from ADR-0002 on every game: **there is no way to lose.** Wrong input never takes
progress away.

## Layer 3: human only (a machine cannot judge these)

Hand these to Brian and say plainly that you did not verify them:

- How the synthesized WebAudio sounds (pops, piano notes, celebration) actually sound.
- Whether the Web Speech voice is audible and says the word clearly (it varies by OS and browser,
  and Chrome may block speech until the first click).
- Whether the microphone voice commands on the spelling page work (needs a real mic and a permission prompt).
- Whether a 4-5 year old can actually play it: target sizes, pace, reading load, and whether it is fun.
- Touch input on a real tablet.

## Report

End with: which layers ran, what you saw (with any console errors quoted), and the Layer 3 list
handed back as not verified.
