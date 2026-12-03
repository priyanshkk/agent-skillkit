---
name: release-notes
description: Use when turning a commit range or PR list into release notes; writes user-facing changes grouped by impact, with breaking changes and upgrade steps first.
version: 1.0.0
tags: [release, changelog, git]
---

# Release Notes

## When to use

A tag is about to ship and the notes must be written from commits, merged PRs or a diff range.

## Inputs

- The range: `git log <last-tag>..HEAD --oneline` or the merged PR list.
- The audience: end users, integrators, or internal operators.
- The version number and date.

## Steps

1. Collect raw units: commit subject, PR title, linked issue. Ignore merge commits, version bumps and lockfile-only changes.
2. Rewrite each unit as a user outcome, not an implementation step: "Exports now keep column order" beats "fix sort in csv writer".
3. Group by impact: Breaking, Added, Changed, Fixed, Security, Deprecated. Drop empty groups.
4. Put breaking changes first with the exact upgrade action and the version it affects. One line each, no marketing.
5. Merge duplicates that describe one change; split commits that bundle unrelated behaviour.
6. Mark anything unverified as such: if a fix has no test or manual check, say "needs verification" rather than promising it.
7. End with the install or upgrade command and the full diff link.

## Output

```
## vX.Y.Z — YYYY-MM-DD

### Breaking
- <change> — upgrade: <action>

### Added
- <user-visible outcome>

### Fixed
- <what was broken> -> <what happens now>

### Security
- <issue class> — <affected versions>

Install: <command>
Full diff: <compare link>
```

## Rules

- Only claim what the diff or tests support; never invent a feature from a commit title.
- No internal ticket numbers in user-facing headings; keep them in a trailing "Internal" line if needed.
- Credit external contributors by handle when known.
- Keep each bullet under 120 characters; a reader should finish in 40 seconds.

## Done when

Every bullet maps to a real commit or PR, breaking changes have upgrade steps, and the install command and diff link are present.
