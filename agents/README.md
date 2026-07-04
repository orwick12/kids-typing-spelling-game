# Agents in this project

These are lightweight, project-specific role notes for the kids-typing spelling game.
They predate the global role-skill convention and have **no frontmatter**, so Claude
Code does not load them as skills — they are reference notes only.

## Overlap with the global role set

Three of these concepts now also exist as canonical, de-branded role definitions under
`~/.claude/skills/roles/` (shared across projects):

| This project's note | Global role definition |
|---|---|
| `qa.md`            | `~/.claude/skills/roles/qa-engineer/` |
| `tech-architect.md` | `~/.claude/skills/roles/software-architect/` |
| `pm-integrator.md`  | `~/.claude/skills/roles/project-manager/` (with some product-owner overlap) |

Prefer the global definitions if you want the fuller, maintained versions. The local
notes are kept for this project's specific framing.

Note: nested `roles/<role>/SKILL.md` files (local or global) are **not** auto-registered
as invocable `/skill` commands by Claude Code — they are read as role-convention
documents when you ask Claude to "assume the <role> role."

## Project-specific agents (no global equivalent — leave as-is)

- `content-builder.md`
- `game-designer.md`
- `learning-designer.md`
- `ux-ui.md`
