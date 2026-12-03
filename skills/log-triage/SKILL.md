---
name: log-triage
description: Use when an application, CI job or server log is noisy and the failing cause is unclear; turns raw logs into a ranked, evidence-backed hypothesis list.
version: 1.0.0
tags: [debugging, logs, incident]
---

# Log Triage

## When to use

A log file, CI output or crash dump is in front of you and the real failure is buried under retries, warnings and deprecation noise.

## Inputs

- The log text, or a path and time window to read.
- The symptom: what the user or test expected versus what happened.
- Optional: the last change (commit, config edit, deploy) before the failure started.

## Steps

1. Establish the window. Find the first and last timestamp. If none exist, note that the log has no clock and work by position instead.
2. Cut noise before reading: drop health-check lines, repeated `200`/`OK` access logs, `DeprecationWarning`, retry storms of the same message, and stack frames below the top 5.
3. Extract a signal table: timestamp, level, service, message, count. Collapse duplicates into `xN` with first and last occurrence.
4. Find the first error, not the loudest one. The loudest error is usually a downstream symptom; the first failure in time order is usually the cause.
5. Look for the boundary: the last successful operation and the first failing one. State what changed between them.
6. Map each candidate cause to evidence and a falsifying test. A hypothesis without a test is a guess, so label it as one.
7. Rank: direct evidence first, then correlated timing, then speculation.

## Output

```
Symptom:      <one line>
Window:       <first> .. <last>
First error:  <timestamp> <service> <message>
Signal:       <the 1-3 lines that explain it>
Cause:        <most likely cause + confidence>
Rule out:     <cause> — because <evidence>
Next check:   <single cheapest command or query>
```

## Rules

- Quote log lines exactly, trimmed to the meaningful part; never paraphrase an error string.
- Never claim a root cause from correlation alone. Say "correlated", not "caused".
- If two hypotheses survive, give the cheapest discriminating test for each.
- If the log is truncated or missing the failure window, say so instead of filling the gap.

## Done when

The output names one leading cause with quoted evidence, at least one ruled-out alternative, and one concrete next check.
