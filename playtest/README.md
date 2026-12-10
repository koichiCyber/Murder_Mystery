# Playtest team / Nhóm thử nghiệm

Agents live in `.claude/agents/`. They pass work through the files in this folder.

| Agent | Job | Writes |
|---|---|---|
| `game-tester` | Run bot games and UI flows, find bugs | `bugs.md`, `stats.md`, `scripts/` |
| `game-critic` | Play and give player feedback | `feedback.md` |
| `game-fixer` | Fix logged bugs, verify | updates `bugs.md`, game code |
| `rules-designer` | Revise rules and balance from feedback and stats | `rules-changes.md`, engine, rules text |
| `graphics-artist` | Improve visuals, before/after screenshots | CSS, render code, card art |

Loop: tester + critic (in parallel) -> fixer + rules designer + graphics artist -> tester again to verify. The lead (main Claude session) reviews the diffs and commits.

Ask Claude e.g. "run the playtest team", or one agent: "use the game-tester agent on Ultima Hard".
Screenshots in `shots/` are not committed.
