---
name: sql-explain
description: Use when a SQL query is slow; explains the plan in plain language, names the real bottleneck, and rewrites the query or index instead of guessing.
version: 1.0.0
tags: [sql, performance, database]
---

# SQL Explain and Rewrite

## When to use

A query is slow, a plan looks strange, or a rewrite is proposed without proof of why it helps.

## Inputs

- The query, with real parameter values if the database plans differently for them.
- The plan: `EXPLAIN (ANALYZE, BUFFERS)` on PostgreSQL, `EXPLAIN ANALYZE` on MySQL 8, or the actual plan from the system's own tooling.
- Table sizes and available indexes (or `\d+ table` / `SHOW CREATE TABLE`).

## Steps

1. Read the plan bottom-up: the innermost node produces rows first, everything above consumes them.
2. Compare estimated rows with actual rows at each node. A 10x or more gap means stale statistics or a bad selectivity assumption — say which node.
3. Find where time is spent, not where it looks scary. A sequential scan on a 200-row table is fine; a nested loop with 2M iterations is not.
4. Classify the bottleneck: missing index, wrong join order, non-sargable predicate (`WHERE lower(email) = ...`), function on an indexed column, sort spill to disk, or N+1 from the caller.
5. Propose the smallest change first: a predicate rewrite, then an index, then a query restructure, then schema.
6. For each proposed index, state the leading column and why, its write cost, and the query it serves. Drop any index that only serves a one-off report.
7. Re-run the plan for the rewrite and compare node by node, not just total time.

## Output

```
Bottleneck: <node> — <what it does> — <estimated vs actual rows / time share>
Why:        <statistic, predicate or join causing it>
Fix:        <smallest change>
Expected:   <plan change, e.g. Seq Scan -> Index Scan using orders_user_created_idx>
Cost:       <write amplification, deploy step, behaviour change>
Risk:       <what could regress, and the check that catches it>
```

## Rules

- Never recommend an index without naming the column order and the query it serves.
- Never claim an improvement without a new plan or measured timing.
- Mention correctness side effects (NULLs, collation, timezone, `LIMIT` without `ORDER BY`) before performance.
- If the plan was taken on a tiny dataset, say the timings are not representative.

## Done when

One bottleneck is named with plan evidence, one fix is proposed with its plan delta, and the correctness risks are stated.
