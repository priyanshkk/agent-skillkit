# agent-skillkit

[![CI](https://github.com/priyanshkk/agent-skillkit/actions/workflows/ci.yml/badge.svg)](https://github.com/priyanshkk/agent-skillkit/actions/workflows/ci.yml)
[![Node 18+](https://img.shields.io/badge/node-18%2B-brightgreen)](https://nodejs.org)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-blue)](package.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-black)](LICENSE)

Portable, validated skill packs for coding agents — and a tiny CLI that installs them into the agent you actually use.

Agent skills are having a moment: instead of pasting the same instructions into every new chat, you ship a folder with a `SKILL.md` that any skill-aware agent can load. Most collections are big and unverified. This one stays small, checks itself, and has tests.

## Why

- **One source, many agents.** The same skill installs into Claude Code (`.claude/skills/`), the generic agent layout (`.agents/skills/`) or Cursor rules (`.cursor/rules/*.mdc`).
- **Validated, not vibes.** `skillkit validate` enforces naming, description length, structure, line budget and no leftover `TODO`s. CI runs it on every push.
- **Zero dependencies.** Node 18+, no install step, no lockfile, no supply chain.
- **Small on purpose.** Five skills that each encode a real review or debugging workflow, not 200 prompt wrappers.

## Quickstart

```bash
git clone https://github.com/priyanshkk/agent-skillkit.git
cd agent-skillkit

node bin/skillkit.js list
node bin/skillkit.js validate

# install into the project you are working on
node bin/skillkit.js install log-triage --to claude --root ../my-app
node bin/skillkit.js install --all --to agents --root ../my-app
```

Or link it globally:

```bash
npm link
skillkit list
```

## Commands

| Command | What it does |
| --- | --- |
| `skillkit list [--json]` | Show available skills with version and description. |
| `skillkit validate [name...] [--json]` | Check frontmatter, structure and line budget. Exit code 1 on failure. |
| `skillkit info <name>` | Print one skill's metadata and file path. |
| `skillkit install <name\|--all> --to <target> [--root DIR] [--dry-run] [--force]` | Copy a validated skill into a project. |
| `skillkit remove <name> --to <target> [--root DIR]` | Remove an installed skill. |
| `skillkit new <name> [--skills DIR]` | Scaffold a skill that already passes validation. |

Targets: `claude` → `.claude/skills/<name>/SKILL.md`, `agents` → `.agents/skills/<name>/SKILL.md`, `cursor` → `.cursor/rules/<name>.mdc`.

## Included skills

| Skill | Use it when | Output |
| --- | --- | --- |
| `log-triage` | A log or CI output is noisy and the failure is buried | Ranked cause with quoted evidence and one next check |
| `pr-review` | A diff needs review that is not a style monologue | Blocking vs non-blocking findings with file:line and fix |
| `sql-explain` | A query is slow and the plan is unreadable | Bottleneck node, smallest fix, plan delta, correctness risk |
| `api-contract-diff` | You are about to ship an API change | Breaking/compatible split with consumers and migration |
| `release-notes` | A tag is about to ship | User-facing notes grouped by impact, breaking first |

## What a skill looks like

```markdown
---
name: log-triage
description: Use when a log is noisy and the failing cause is unclear; returns a ranked, evidence-backed list.
version: 1.0.0
tags: [debugging, logs]
---

# Log Triage

## When to use
...

## Steps
1. ...

## Done when
...
```

Rules enforced by `validate`:

- `name` is kebab-case and matches the folder name.
- `description` is 20–400 characters and says the outcome, not the vibe.
- Body has a `#` title and at least two `##` sections.
- Body stays under 500 lines (push detail into `references/`).
- No `TODO` or `TBD` shipped.

## Add your own

```bash
node bin/skillkit.js new my-skill
node bin/skillkit.js validate my-skill
node bin/skillkit.js install my-skill --to claude --root ../my-app
```

See [docs/writing-skills.md](docs/writing-skills.md) for what makes a skill load reliably and what to leave out.

## Tests

```bash
npm test        # node:test, 9 tests, no install needed
npm run lint    # validates every shipped skill
```

CI (`.github/workflows/ci.yml`) runs both on Node 18, 20 and 22.

## License

MIT
