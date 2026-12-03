# Writing a skill that actually loads

A skill is a folder with a `SKILL.md`. The agent sees two things: the frontmatter (used to decide whether the skill applies) and the body (the workflow). Everything else is ignored unless the body tells the agent to open it.

## The description decides everything

The description is the only text an agent reads before choosing a skill. Write it as a trigger, not a title.

- Good: `Use when a CI job fails and the log is noisy; returns the first real error with quoted evidence.`
- Bad: `A powerful debugging assistant for all your log needs.`

Include the situation ("when ..."), the object ("log", "diff", "query"), and the outcome. Keep it under 400 characters; over that, most runtimes truncate or skip it.

## Body shape

```
# Title

## When to use      -> the trigger, restated concretely
## Inputs           -> what must be in front of you
## Steps            -> ordered, imperative, checkable
## Output           -> the exact shape to produce
## Rules            -> the failure modes to avoid
## Done when        -> the stopping condition
```

Two sections minimum for the validator, but the shape above is what makes a skill predictable across models.

## Rules that keep skills small

1. One job per skill. "Review a PR" is a skill; "be a senior engineer" is a personality.
2. Write steps as actions, not descriptions: "Quote the log line exactly" beats "be precise".
3. Put the stopping condition last. An agent without one keeps going.
4. Cut anything the model already does by default: no "think step by step", no "be helpful".
5. Keep it under 500 lines. Examples that exceed that belong in `references/` and only get read on demand.
6. Never ship `TODO`. A placeholder teaches the agent to improvise.

## Versioning

Use semver in `version`. Bump minor when the workflow changes, patch when wording or rules tighten, major when the output shape changes — downstream automations parse that output.

## Testing a skill

There is no unit test for prose, but there are three cheap checks:

1. `skillkit validate <name>` — structure, naming, budget.
2. Run it on a real artifact you already know the answer to, and diff the output against your own conclusion.
3. Run it on an artifact with a missing input, and confirm it says "missing" instead of inventing one.
