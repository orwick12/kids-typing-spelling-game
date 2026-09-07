# Lessons Learned

## 2026-06-17 — Kids Spelling Game v2 Polish

**What I set out to do:** fix bugs, add a progress bar + sticker rewards to hold my
daughter's attention longer, and make a very "MySpace" rainbow UI look professional.

**What worked well**
- *Brainstorm before building.* Walking the idea through one question at a time
  surfaced the real design driver early: an endless word stream has nothing to "fill
  up," so a progress bar needs a structure. That led to 5-word rounds + a sticker per
  round — a decision that shaped everything else, made before a line of code.
- *Constraints change architecture.* "She just double-clicks index.html" (file://)
  quietly ruled out ES modules and Google-Fonts CDN calls. Catching that during design
  avoided a "why won't it load?" surprise later.
- *Design as subtraction.* The professional look came mostly from *removing* things —
  animated rainbow background, rainbow text, rainbow borders, Comic Sans — then adding
  one calm accent color and motion only where it rewards. Less, but designed.
- *Testing a "browser game" without a browser.* No build, no framework — but I still
  proved it works: split the logic into pure modules, then ran game.js inside a Node
  `vm` sandbox with stubbed DOM / Web-Speech APIs and drove a full 5-word round. 34
  automated checks (incl. every bug-fix guard and the persistence flow) before ever
  opening Chrome. The honest caveat: automation can't judge how it *looks* — that still
  needs a human glance.

**Takeaway**
The highest-leverage work was thinking, not typing: the round structure and the
file:// constraint were both "cheap to decide, expensive to retrofit." And even a
tiny no-framework project benefits from real tests — you just have to mock the
environment instead of reaching for a test runner.

## 2026-06-19 — Game Hub + Balloon Pop (second game)

**What I set out to do:** add a home page so my daughter can pick between games, and
build a second game — "Balloon Pop," a no-failure, fast-letter-finding arcade mode —
reusing the existing engine.

**What worked well**
- *Refactor first, behind a safety net.* Before adding anything new, I extracted the
  shared bits (TTS, confetti) out of the one big `game.js` into `tts.js`/`confetti.js`,
  with the rule "the spelling game must play identically." The pre-existing tests were
  the guardrail: they stayed green through the rename and extraction, so I knew I hadn't
  broken the working game before building the new one. Separating "pure refactor" from
  "new feature" kept each step verifiable.
- *Multi-page beat single-page-app.* The old code was all global scope and auto-ran on
  load. Rather than rewrite it into init/teardown for a view-switcher (risky), each game
  got its own HTML page. Total isolation, the working game barely changed, and "Home" is
  just a link. The boring choice was the right one.
- *Design a knob, not a guess.* The "won't she get overwhelmed?" worry became a concrete
  feature: a 🐢/🐇/🚀 speed picker defaulting to Slow, persisted. Speed is one multiplier,
  so it was cheap to build — and it puts the overwhelm control in the parent's hands
  instead of hoping a fixed speed happens to fit.
- *No new asset files, ever.* The "pop" sound is synthesized in WebAudio; rewards are
  emoji. Kept the whole thing double-click-to-run with zero dependencies.
- *Same no-browser test trick, twice.* Reused the `vm`-sandbox pattern for a new
  `balloon-flow` test that loads the real page scripts (stubbing canvas + WebAudio +
  rAF) and drives a full 10-pop round — proving `balloon.js` actually wires up and
  completes, not just that it parses. 66 automated checks total before Chrome.

**Takeaway**
When adding to working code, the first move isn't the new feature — it's making the
old code safe to build on, with the existing tests proving you didn't break it. And the
cheapest fix for "what if it's too hard for her" was turning the fear into a setting.

## 2026-06-19 — Letter Piano (3rd game, driven by playtest data)

**What I set out to do:** after my daughter played the games, she liked Balloon Pop far
more than the typing game. So instead of guessing what to build next, I let that signal
steer it: keep the arcade letter-finding she loved, but make the reward *making a real
song*. The result is a letter-labeled piano that plays kids' songs as she finds the keys.

**What worked well**
- *Let playtest feedback pick the roadmap.* The "she liked the arcade one more" comment
  was the most valuable design input of the whole project — more than any feature idea I
  had. I wrote it down as a durable preference (no-failure, no-reading, single-input,
  instant reward) and every new idea got measured against it. The piano won because it
  hits all of those *and* sneaks in the same letter-finding skill.
- *The mechanic that's impossible to lose.* "Any key always sounds, but only the right key
  advances the song" is the whole game in one sentence. It means there's no wrong note —
  exploration always sounds musical, and the tune just *emerges* when she finds the right
  keys quickly. Designing for "can't fail" made the rules simpler, not more complex.
- *Synthesis over assets, again.* Real piano notes without shipping a single audio file —
  WebAudio oscillators + an envelope. Same move as the "pop" sound. Keeps the whole thing
  double-click-to-run with zero dependencies, and made the pitch table unit-testable.
- *The test pattern is now a habit.* Third game, third time reusing the same two-layer
  approach: pure logic in its own module + a vm-sandbox "flow" test that loads the real
  page and plays a whole song. 86 automated checks across the project before opening Chrome.

**Takeaway**
The best feature idea came from watching a 4-year-old play, not from brainstorming. Ship
something small, watch what lands, and let the winner tell you what to build next — the
data beats the plan.
