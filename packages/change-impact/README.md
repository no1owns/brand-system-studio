# @brand-system-studio/change-impact

Phase 0, Step G — the central Phase 0 acceptance test: **brand change intelligence**.

Given a changed token path (e.g. a primitive color edit), this package determines,
deterministically, which deliverables are actually affected, and proposes new
revisions for them — without mutating anything already approved, and without
dropping any intentional creative override along the way.

This is plain dependency-graph traversal, not AI inference. The only "intelligence"
is: build the alias graph once, invert it, and walk it.

## What it does

1. **`buildAliasGraph(system, theme)`** (`src/aliasGraph.js`) flattens a resolved
   token system/theme and records every token's direct `{alias}` references,
   producing both a forward map (token → what it points to) and a reverse map
   (token → what points to it).

2. **`transitivelyAffected(graph, changedPath)`** walks the reverse map breadth-first
   from the changed token to every path that transitively depends on it.

3. **`findImpactedDeliverables(campaign, affectedPaths)`** (`src/impact.js`) checks
   each deliverable's approved revision against the affected set — a deliverable is
   impacted only if it actually declares a dependency on one of those paths. A
   deliverable whose field is covered by an `IntentionalOverride` is correctly
   *excluded* when only the overridden token changes, because the override, not the
   live token, is authoritative for that field.

4. **`proposeRevisionsForChange(...)`** re-renders each impacted deliverable with the
   new token values and creates a new `proposed` `DeliverableRevision` via
   `brand-model`'s immutable `reviseDeliverableRevision` — the approved original is
   never touched, remains addressable, and stays the deliverable's current revision
   until someone explicitly accepts the proposal. Any `IntentionalOverride` the
   deliverable already had is carried forward as a *new* override record pointing at
   the new revision's id — the old override is never mutated, and its value is
   preserved exactly.

## Why this proves the acceptance test

- **Deterministic, not AI-inferred:** the whole mechanism is graph construction +
  BFS over real alias references extracted from the token system. No model call,
  no heuristic guessing.
- **Selective:** `tests/impact.test.mjs` includes a negative case — changing a token
  that only the display ad's override shadows affects zero deliverables for that
  specific override field, while a shared action-color change correctly reaches all
  four deliverables.
- **Non-destructive:** every approved original is asserted, byte-for-byte, to be
  unchanged after a proposal is generated.
- **Override-safe:** the override-preservation test asserts the override's recorded
  value is identical before and after a proposal that changes an unrelated token on
  the same deliverable.
- **Inspectable before acceptance:** `scripts/demo.mjs` prints the affected tokens,
  impacted deliverables, and proposed revisions, explicitly labeled as awaiting
  review — nothing in this package auto-approves a proposal.

## Running it

```sh
node --test tests/*.test.mjs   # 5/5 tests
node scripts/demo.mjs          # human-readable impact report
```

Depends on `@brand-system-studio/token-engine`, `@brand-system-studio/brand-model`,
and `@brand-system-studio/campaign-fixture` via relative imports (no workspace file
is set up yet in this repo — see `docs/DECISIONS.md`).

## Known gap

This package operates only on the token alias graph. A real implementation would
also need to track dependencies on `BrandRule`s and `Asset`s (e.g. "this deliverable
depends on brand rule X" or "this deliverable embeds asset Y"), not just token
aliases, to fully match the canonical model's dependency surface described in
`docs/architecture.md`. Flagged here for the Option A/B/C recommendation, not solved
in Phase 0.
