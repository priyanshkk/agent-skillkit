---
name: pr-review
description: Use when reviewing a pull request or a local diff; produces severity-ranked findings with file, line, evidence and a concrete fix, and separates must-fix from taste.
version: 1.0.0
tags: [code-review, git, quality]
---

# Pull Request Review

## When to use

A diff is ready for review, yours or someone else's, and the review must be useful rather than a style monologue.

## Inputs

- The diff (`git diff`, a PR URL, or a list of changed files).
- What the change claims to do (PR title, description, linked issue).
- The project's real constraints: runtime, target users, deploy process.

## Steps

1. Read the claim first, then the tests, then the code. If the tests do not express the claim, that is finding #1.
2. Walk the diff in execution order, not alphabetical file order: entry point, state change, side effects, error paths, output.
3. Check the four failure classes in order: correctness, data loss or security, resource leaks, then operability (logs, metrics, rollback).
4. For every finding, name the exact location and the input that breaks it. "This could fail" is not a finding; "passing `null` here throws at line 42" is.
5. Separate blocking from non-blocking. Style, naming and micro-optimizations go under "nits" and never block.
6. Verify the author's own claims where cheap: run the test, open the route, check the migration is reversible.
7. End with what is genuinely good, specifically, so the author knows what to keep.

## Output

```
Verdict: approve | approve with comments | request changes

Blocking
1. <file>:<line> — <problem>. Breaks when <input/case>. Fix: <change>.

Non-blocking
- <file>:<line> — <suggestion>, because <reason>.

Verified
- <claim checked and how>

Nice
- <specific thing done well>
```

## Rules

- Max 5 blocking items; if there are more, the change is too large — say that and ask for a split.
- Never suggest a rewrite when a two-line fix does the job.
- If you did not run it, say "not verified by execution" rather than implying you did.
- Do not review generated files, lockfiles or vendored code line by line; check only that they changed as expected.

## Done when

Each blocking finding has a location, a triggering case and a fix, and the verdict follows directly from the findings.
