# Phase 1 — Purpose-built workspace

Owner approved Option B after Phase 0. Branch phase-1/workspace derives from phase-0/feasibility-poc. Read AGENTS.md, docs/architecture.md, docs/phase-0.md, docs/HANDOFF.md, docs/VALIDATION.md and this plan. Phase 1 supersedes the provisional shell recommendation only; preserve domain architecture and existing guardrails. No deployment or merge to main. Public repo: fictional assets only.

## 1A — Core consolidation (authorized to proceed)
- Inventory package APIs, imports, fixture coupling and licenses; record actual baseline test results. Preserve all five packages and the reference module snapshot as an experiment. Establish a single workspace with explicit local package dependencies and reproducible root commands. No vendored copies of canonical source; no registry publish. Choose tooling after inspecting actual manifests; document rationale.
- Separate reusable campaign/rendering functionality from fixture data. No app imports from tests or generated fixtures.
- Generalize deterministic impact graph to typed token, asset, rule, messaging and template references where actual consumers exist. Stable IDs and pinned revisions; track direct/transitive edges, explicit overrides, archives, unrelated changes and missing references. Never auto-approve; maintain approved originals and render reproducibility. Test logo replacement, rule revision and messaging update using real declared dependencies; rule changes trigger review, not blind layout edits.
- Create two actual application systems with shared parent brand, different channel constraints, and tested inheritance/exception behavior. Keep existing four campaign outputs.
- Add persistence contract and local file-backed implementation with atomic writes, revision conflict checks, schema validation/migrations, safe relative asset paths, export/import and recovery. Do not expose arbitrary file access. No cloud/auth.
- Validate DTCG shape against published spec and report actual external import compatibility separately. Do not block on unavailable Figma/Tokens Studio access.
- Root regression command must include original 130 tests or documented equivalent coverage plus new tests. Reference suite is separate and documented, not falsely counted as product tests.

## 1B — Product design (review gate)
Design a purpose-built workspace for creative directors, designers, marketers and agents. Prioritize the primary flow: create/import brand > define identity, messaging, rules, assets and tokens > create application systems > create campaign brief > generate or edit connected deliverables > inspect change impact > review/approve > export and handoff. Propose information architecture, key screen wireframes, states and responsive/accessibility patterns; compare 2 distinct visual directions with rationale. No premature production UI build. Owner reviews and approves direction before 1C. Use existing brand/creative domain vocabulary, not generic developer dashboard. Avoid inventing brand/product identity without approval.

## 1C — Functional workspace (after design approval)
React + TypeScript/Vite is preferred provisional choice; justify alternatives. Use existing packages via stable APIs. Keep shell separate from canonical storage and renderers. Local-only editing and persistence, accessible keyboard navigation, useful empty/loading/error states, clear draft/approved statuses. Workspace: brand overview, identity/voice, token editing (guided/exact, reuse alias/validation/history), searchable asset library, channel systems, campaign brief and deliverable gallery, composition preview/edit controls for supported fields, revision comparison/change impact, agent bundle export. Every visible control must work or explicitly be marked unavailable. Do not build fake integrations or promise full vector/timeline/deck editors. Renderers resolve canonical inputs; exported approved revision must remain reproducible after brand changes.

## 1D — Workflow validation
Exercise fictional Nordlight brand across two systems and four deliverables in browser. Create/edit brand, upload safe sample asset, edit tokens and messaging, create campaign, edit supported composition field, change logo/token/rule, see affected/unaffected items and preserved overrides, inspect proposed revisions and approve deliberately, reopen persisted workspace, export portable bundle. Test failures, invalid inputs, conflicting writes, migrations, keyboard navigation, responsive layouts and contrast. Validate four standalone outputs where practical: web HTML, social SVG/PNG, display HTML/image, email HTML (not cross-client certified). Manifest distinguishes preview, source, rendered and production readiness. Add binary-safe archive with manifest hashes and round-trip tests if needed for real exports. Do not label production-ready without channel checks.

## Deliverables and tracking
Update docs/DECISIONS.md, WORKLOG.md, VALIDATION.md and HANDOFF.md with concrete evidence, unresolved issues and branch/commit references. Use docs/phase-1-ux.md for design review artifacts. Commit small reversible changes; push to phase-1/workspace only or a child branch. No automatic merge or deploy.

## Acceptance gates
1A: reproducible install/test, no duplicated source, typed dependency tests for tokens/assets/rules, two systems, persistence contract and negative tests. 1B: owner explicitly approves UX direction. 1C/1D: real browser workflows, no fake controls, persisted reload, approved revisions remain unchanged, meaningful export and documented limitations. Ask before paid services, real client assets, external writes, licensing changes, major scope changes, merge or deploy.

## Status
**1A complete.** All seven bullets above implemented and verified on `phase-1/workspace`:
single npm workspace with explicit local deps (`npm install && npm test`, 157/157, up
from Phase 0's 130); `renderers` extracted from `campaign-fixture` to fix the one real
"app imports from fixture" violation found; `change-impact` generalized to typed
token/rule/asset/messaging references with rule changes producing a review flag instead
of an auto-regenerated proposal; a second real `ApplicationSystem` with tested,
non-leaking rule inheritance/exceptions; a persistence contract + local file-backed store
(atomic writes, conflict checks, migration, safe asset paths, export/import, corruption
recovery); the DTCG color/dimension/fontWeight/alias shapes verified against the real
published spec text for the first time (one real bug fixed — the `none` color-component
keyword — everything else found documented, not fixed, per the "actual consumers exist"
guidance). Full evidence: `docs/VALIDATION.md`. Decisions and rationale: `docs/DECISIONS.md`
D10–D15. Full 1A handoff, open issues, and recommended UX/design constraints for the
Figma exploration: `docs/HANDOFF.md`'s "Phase 1A handoff" section.

**1B is in progress separately** — product design exploration in Figma, outside this repo.
1C does not begin until the owner approves a direction, per this doc's own acceptance gate.
