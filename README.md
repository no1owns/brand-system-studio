# brand-system-studio

A canonical brand/creative-operations platform, built as a feasibility proof-of-concept
(Phase 0) and now under active engineering as a purpose-built workspace (Phase 1,
`phase-1/workspace`). See `AGENTS.md` for the guardrails every change here operates under,
and `docs/architecture.md`/`docs/phase-0.md`/`docs/phase-1.md` for scope.

## Workspace

This is a single npm workspace (`workspaces: ["packages/*"]` — see `docs/DECISIONS.md` D10
for why npm, not pnpm). Every package under `packages/` is a small, framework-free Node
package with its own `README.md`, tested with Node's built-in test runner.

```sh
npm install   # wires up every package's real cross-package dependencies
npm test      # runs every package's test suite, one command, root of the repo
```

| Package | What it is |
| --- | --- |
| `@brand-system-studio/token-engine` | DTCG-shaped design token engine (schema, resolution, validation, export) — extracted from `no1owns/ForgeHQ` |
| `@brand-system-studio/brand-model` | Canonical, versioned, immutable-approved-revision domain model (Brand, Campaign, Deliverable, ApplicationSystem, etc.) |
| `@brand-system-studio/renderers` | Channel-appropriate render adapters (landing page, social, display ad, email) — reusable, not tied to any one brand |
| `@brand-system-studio/campaign-fixture` | A fictional B2B brand ("Nordlight Systems") and campaign, used as the shared fixture across the packages below |
| `@brand-system-studio/change-impact` | Deterministic (not AI-inferred) dependency tracking from a changed token/rule/asset/messaging field to the deliverables that depend on it |
| `@brand-system-studio/portability` | A self-describing, portable brand+campaign context package, with real channel exports |
| `@brand-system-studio/persistence` | A persistence contract and a local, file-backed implementation for canonical entities — atomic writes, conflict checks, migration, safe asset paths, export/import |

`experiments/design-studio-brand-foundation-module/` is a Phase 0 snapshot of a workspace
module built against `itspatmorgan/design-studio`'s extension mechanism — kept for the
record, not part of the npm workspace, not a runtime dependency of anything above it (see
`docs/HANDOFF.md`'s Option A/B/C recommendation for why).

## Status

See `docs/phase-1.md` for the current phase's scope and `docs/VALIDATION.md` for real,
executed command output backing every claim made in this repo's documentation.
