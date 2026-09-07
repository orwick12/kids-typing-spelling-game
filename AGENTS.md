# kids-typing-spelling-game

The global working agreement applies in full — Claude Code reads it from `~/.claude/CLAUDE.md`,
Codex from `~/.codex/AGENTS.md` (the same file). This file adds only what is specific to this
project, and it is the canonical instructions for every agent. Keep it flat: no `@` import lines
(that syntax is Claude-only, and Codex reads it as literal text).

## What this is

A browser-only, no-accounts, no-build game hub for a 4-5 year old learning letters: three games —
🔤 Spelling (`spelling.html`), 🎈 Balloon Pop (`balloon.html`), 🎹 Letter Piano (`piano.html`) — off
a home page (`index.html`), sharing a small engine (`tts.js`, `confetti.js`, `board.js`,
`sounds.js`, `storage.js`). Single device, single kid, localStorage only (ADR-0001).

## Commands

```bash
make help     # list every target
make check    # THE GATE - syntax-checks every script, then runs all 6 test suites
```

Play it by opening `index.html` directly in Chrome (double-click, `file://`). No server, no build.

## Architecture constraints — read before editing any game

- **Every file opens via `file://`.** No ES modules, no CDN/asset dependencies, no bundler. Every
  `<script src>` is a bare filename in the project root — flat layout, no subfolders for source.
- **No audio/image asset files, ever.** Sounds are synthesized in WebAudio (`sounds.js`); rewards
  are emoji. Keep it that way — it's what keeps the whole thing double-click-to-run.
- **Pure logic separated from DOM.** Each game splits into a pure, Node-testable logic/data module
  (`*-logic.js`, `words.js`, `songs.js`, `storage.js`, `stickers.js`) and a DOM-bound page script.
  Put game rules in the pure module; only rendering/wiring belongs in the page script.
- **Test pattern (all three games follow it):** a `tests/<x>-logic.test.js` unit suite over the
  pure module, plus a `tests/<x>-flow.test.js` that loads the real page script in a stubbed-browser
  Node `vm` sandbox (DOM/canvas/WebAudio/Web-Speech/rAF stubs) and drives a full round — proving
  the page wires up, not just that it parses. Follow this pattern when adding a game.
- **No failure state in any game.** Wrong input never loses progress; it just doesn't advance. This
  is a deliberate design constraint (ADR-0002), not an oversight — don't add a lose condition.

## Where things live

- `tasks/todo.md` — the working plan for the current task.
- `tasks/lessons.md` — durable corrections, read at the start of each session.
- `tasks/handoff.md` — the session passdown, newest entry on top.
- `docs/adr/` — accepted decision records (browser-only/no-accounts, target age, rounds/stickers).
  Read before revisiting a foundational choice.
- `docs/superpowers/specs/` — the design spec for each game, written before it was built. Read the
  spec for the game you're touching, not the whole directory.
- `docs/learning.md` — retrospective notes per past feature (what worked, what didn't). Read when
  starting a new game or a significant feature, for the testing/design patterns already in use.
- `docs/plans/` — finished implementation plans, kept for reference.
- `agents/` — project-specific role notes (content-builder, game-designer, learning-designer,
  ux-ui); `agents/README.md` maps them against the global role skills.

## Plan → build

- Write the working plan to `tasks/todo.md` with checkable items, and check in before implementing.
- When the work is done, add a short review section to `tasks/todo.md`.

## Memory

- When corrected, append a rule to `tasks/lessons.md`: date, what was corrected, preferred
  approach. Review `tasks/lessons.md` at the start of each session.

## Verify before done

Run `make check`. Don't mark a task done on untested code, and say plainly what wasn't verified.
Human-only check: how the synthesized audio actually sounds, and whether a game plays well with a
4-5 year old — not automatable, flag it and hand it to Brian.
