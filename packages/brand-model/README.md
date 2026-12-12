# @brand-system-studio/brand-model

The canonical domain model (Phase 0, Step D; extended Phase 1A): framework-free versioned schemas and an immutability-enforcing lifecycle for Brand, Brand version, Asset, Brand rule, Application system, Project, Campaign, Deliverable, Deliverable revision, Approval, and Intentional override.

## Design

- Every entity has a stable, kind-prefixed id (`src/ids.js`, e.g. `brand_<uuid>`) and an explicit `schemaVersion` (`src/schema.js`, currently `0.2.0`).
- Entities are immutable value objects. Nothing in this package ever mutates an entity it's given — `src/entities.js` creates new ones, `src/lifecycle.js` produces new successors.
- **Approved revisions cannot be changed.** `reviseBrandVersion`/`reviseDeliverableRevision` always return a brand-new entity with a new id, pointing back at its predecessor via `supersedes`; if the predecessor was `approved`, the new one is forced to `proposed` (it must go through review again before replacing approved work). The approved original is left exactly as it was approved, forever addressable by its own id — see `tests/lifecycle.test.mjs` for the direct proof (byte-for-byte comparison before/after a revise call).
- `Deliverable.dependsOn` and `IntentionalOverride.target` both use the same `{type: 'token'|'rule'|'asset'|'messaging', path|id|field}` shape (`'messaging'` added Phase 1A — see `docs/DECISIONS.md` D12), which is what `change-impact`'s dependency tracking walks.
- `src/applicationSystems.js`'s `effectiveRulesForSystem(rules, system)` (Phase 1A, D13) resolves a system's inherited rules against its own `ruleExceptions` — a pure query, proven in `tests/applicationSystems.test.mjs` to never let one system's exception leak into a sibling system sharing the same parent brand.

## Test

```sh
npm test   # or: node --test tests/*.test.mjs
```

22 tests: schema validation (including deliberately invalid entities), the full approve → revise → approve → revise lifecycle chain, and application-system rule inheritance/exception resolution (including the no-leak-across-systems proof).
