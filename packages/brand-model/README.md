# @brand-system-studio/brand-model

The canonical domain model (Phase 0, Step D): framework-free versioned schemas and an immutability-enforcing lifecycle for Brand, Brand version, Asset, Brand rule, Application system, Project, Campaign, Deliverable, Deliverable revision, Approval, and Intentional override.

## Design

- Every entity has a stable, kind-prefixed id (`src/ids.js`, e.g. `brand_<uuid>`) and an explicit `schemaVersion` (`src/schema.js`).
- Entities are immutable value objects. Nothing in this package ever mutates an entity it's given — `src/entities.js` creates new ones, `src/lifecycle.js` produces new successors.
- **Approved revisions cannot be changed.** `reviseBrandVersion`/`reviseDeliverableRevision` always return a brand-new entity with a new id, pointing back at its predecessor via `supersedes`; if the predecessor was `approved`, the new one is forced to `proposed` (it must go through review again before replacing approved work). The approved original is left exactly as it was approved, forever addressable by its own id — see `tests/lifecycle.test.mjs` for the direct proof (byte-for-byte comparison before/after a revise call).
- `Deliverable.dependsOn` and `IntentionalOverride.target` both use the same `{type: 'token'|'rule'|'asset', path|id}` shape, which is what Phase 0 Step G's change-impact logic will walk.

## Test

```sh
pnpm test   # or: node --test tests/*.test.mjs
```

18 tests, covering schema validation (including deliberately invalid entities) and the full approve → revise → approve → revise lifecycle chain.
