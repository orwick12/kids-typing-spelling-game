# Review instructions

The worst thing a bug can do in this repo: leave the kid stuck or punished, so a game freezes,
stops taking input, or takes progress away on a wrong answer (that breaks ADR-0002: no failure
state). That is always Important.

- A claim about behavior needs a file and a line as evidence.
- If a bug is part of a pattern, say so, so every case gets fixed.
- Skip lockfiles, generated code, and anything `make check` already catches.
- Style and naming are a Nit. Report five at most.
