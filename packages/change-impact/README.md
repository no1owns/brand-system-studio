# @brand-system-studio/change-impact

Phase 0, Step G — the central Phase 0 acceptance test: **brand change intelligence**.
Generalized in Phase 1A to cover rule, asset, and messaging references, not just tokens.

Given a changed token path, rule, asset, or messaging field, this package determines,
deterministically, which deliverables are actually affected, and proposes new revisions
for them — without mutating anything already approved, and without dropping any
intentional creative override along the way.

This is plain dependency-graph traversal, not AI inference. The only "intelligence"
is: build the alias graph once, invert it, and walk it; for the non-token types, check
a deliverable's declared dependencies directly against the changed set.

## What it does

1. **`buildAliasGraph(system, theme)`** (`src/aliasGraph.js`) flattens a resolved
   token system/theme and records every token's direct `{alias}` references,
   producing both a forward map (token → what it points to) and a reverse map
   (token → what points to it).

2. **`transitivelyAffected(graph, changedPath)`** walks the reverse map breadth-first
   from the changed token to every path that transitively depends on it. Only tokens
   alias into other tokens, so rule/asset/messaging changes have no transitive chain —
   a deliverable either directly declares the reference or it doesn't.

3. **`computeAffected({ system, theme, changedTokenPaths, changedRuleIds, changedAssetIds, changedMessagingFields })`**
   (`src/impact.js`) computes everything affected by a change in one deterministic pass
   across all four types.

4. **`findImpactedDeliverables(campaign, affected)`** checks each deliverable's declared
   `dependsOn` against the affected set — a deliverable is impacted only if it actually
   declares a dependency on one of those references. A deliverable whose field is
   covered by an `IntentionalOverride` is correctly *excluded* when only the overridden
   token changes, because the override, not the live token, is authoritative for that
   field.

5. **`proposeRevisionsForChange(...)`** splits each impacted deliverable's hits into two
   independent concerns:
   - **Token/asset/messaging hits** have a concrete new value to pull in mechanically —
     the deliverable is re-rendered and a new `proposed` `DeliverableRevision` is created
     via `brand-model`'s immutable `reviseDeliverableRevision`. The approved original is
     never touched, remains addressable, and stays the deliverable's current revision
     until someone explicitly accepts the proposal. Any `IntentionalOverride` the
     deliverable already had is carried forward as a *new* override record pointing at
     the new revision's id — the old override is never mutated, and its value is
     preserved exactly.
   - **Rule hits** never produce an auto-generated content proposal. A rule change (e.g.
     "the mark's safe-area requirement was revised") is guidance a human needs to
     evaluate against the actual layout, not a value a renderer can mechanically
     resolve. A rule hit always produces a `reviewFlag` instead — "rule changes trigger
     review, not blind layout edits" (the explicit Phase 1A requirement).

6. **`findUnresolvableDependencies(deliverable, { assetsById, rulesById })`** reports a
   declared asset/rule reference that no longer resolves against the current entity set
   (e.g. an archived or deleted asset) — returned as data for a caller to surface, never
   thrown, since a stale reference is real information for a reviewer, not a crash.

## Why this proves the acceptance test

- **Deterministic, not AI-inferred:** the whole mechanism is graph construction + BFS
  over real alias references, plus direct set-membership checks for rule/asset/messaging
  references. No model call, no heuristic guessing.
- **Selective:** `tests/impact.test.mjs` includes a negative case — changing a token that
  only the display ad's override shadows affects zero deliverables for that specific
  override field, while a shared action-color change correctly reaches all four
  deliverables.
- **Non-destructive:** every approved original is asserted, byte-for-byte, to be
  unchanged after a proposal is generated — including the "rule revision" case, where the
  flagged deliverable's revision is asserted completely untouched (not even a
  not-yet-approved draft gets created).
- **Override-safe:** the override-preservation test asserts the override's recorded value
  is identical before and after a proposal that changes an unrelated token on the same
  deliverable.
- **Type-correct by consequence, not by exception:** a rule hit never reaches the
  render/propose path at all — `proposeRevisionsForChange` only calls `render(...)` when
  a deliverable has at least one *non*-rule hit, so "rule changes don't get auto-edited"
  falls out of the control flow rather than being a special case bolted on afterward.
- **Inspectable before acceptance:** `scripts/demo.mjs` prints the affected
  tokens/rules/assets/messaging, impacted deliverables, proposed revisions, and review
  flags, explicitly labeled as awaiting review — nothing in this package auto-approves a
  proposal.

## Running it

```sh
node --test tests/*.test.mjs   # 9/9 tests
node scripts/demo.mjs          # human-readable impact report, incl. the rule-review scenario
```

Depends on `@brand-system-studio/token-engine` and `@brand-system-studio/brand-model` as
real workspace dependencies (its `src/` has zero fixture coupling — `render` is injected
by the caller, never imported directly); `@brand-system-studio/campaign-fixture` and
`@brand-system-studio/renderers` are `devDependencies`, used only by `scripts/` and
`tests/` to build a demo/test fixture. See `docs/DECISIONS.md` D10–D12.

## Known gaps

- No "template" dependency type — no entity in the canonical model represents a template
  yet, so adding one now would have no real consumer to test against (Phase 1A's own
  guidance: generalize only "where actual consumers exist").
- "Missing reference" detection (`findUnresolvableDependencies`) is a direct id-lookup
  check, not a full archive/soft-delete lifecycle — `brand-model` has no archive status
  yet. This is a deliberately narrow interpretation of the brief's "archives" requirement,
  flagged rather than used to justify building a speculative lifecycle feature. See
  `docs/DECISIONS.md` D12.
