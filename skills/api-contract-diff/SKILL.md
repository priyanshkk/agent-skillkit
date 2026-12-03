---
name: api-contract-diff
description: Use before shipping an API change; compares two OpenAPI or JSON example versions and lists breaking changes, safe changes and the exact consumers to notify.
version: 1.0.0
tags: [api, openapi, backwards-compatibility]
---

# API Contract Diff

## When to use

A schema, endpoint or response shape changed and you need to know whether existing clients keep working.

## Inputs

- Old and new contract: OpenAPI/Swagger JSON, JSON Schema, or two recorded request/response examples.
- Consumer list, if known. Otherwise assume every documented field is consumed.

## Steps

1. Normalize both sides: resolve `$ref`s, sort keys, drop descriptions and examples so formatting noise disappears.
2. Diff by category in this order: paths and methods, request parameters (name, location, required), request body fields, response status codes, response body fields, auth and error format.
3. Classify every difference:
   - Breaking: removed path, removed field, type change, new required request field, narrowed enum, changed status code, changed default, renamed field.
   - Compatible: new optional field, new endpoint, new enum value only if consumers tolerate unknown values, relaxed validation.
4. For optional-but-risky changes, state the assumption: added enum value is compatible only when clients ignore unknown values.
5. Map each breaking change to the endpoint, the consumer, and a migration: version bump, dual-write, deprecation window.
6. Check the error contract too: a changed error body breaks parsers as surely as a changed success body.

## Output

```
Breaking (n)
- <METHOD> <path> — <change> — breaks <consumer/field> — migrate by <step>

Compatible (n)
- <METHOD> <path> — <change>

Unknown / needs owner
- <field> — <why it might break>

Ship decision: safe now | ship behind version | hold
```

## Rules

- Removing a field is breaking even when no code in this repo reads it; external clients count.
- Adding a required request field is always breaking, even with a default on your side.
- Never mark a diff compatible because tests pass — tests rarely cover old clients.
- Quote the exact JSON pointer or parameter name for every item.

## Done when

Every difference is classified, each breaking item has a named consumer and a migration step, and the ship decision follows from the list.
