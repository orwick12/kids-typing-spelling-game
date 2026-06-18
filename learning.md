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
