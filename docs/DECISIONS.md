# Decisions

Record of material decisions made during Phase 0, with rationale. Only decisions within the scope `AGENTS.md` and `docs/phase-0.md` authorize an agent to make without the owner; anything beyond that is logged as a question in `docs/HANDOFF.md` instead, not decided here.

## D1: implementation branch base

Decision: branch `phase-0/feasibility-poc` from `phase-0/architecture`, not from `main`.

Rationale: `main` holds only a stub README; the canonical `AGENTS.md`, `docs/architecture.md`, and `docs/phase-0.md` live on `phase-0/architecture`. `AGENTS.md` itself instructs reading those files before changes — building on top of the branch that contains them keeps that instruction satisfiable and avoids re-deriving already-written architecture docs.

## D2: reference release pin

Decision: pin to `itspatmorgan/design-studio` tag `v0.6.1` (commit `c4141684cb8284d28e727d552ae6f31b31b38b52`).

Rationale: verified via `git ls-remote --tags` that this tag matches the current `main` HEAD exactly — it is both the README's recommendation and the latest released state, so no newer release is being missed and no stale recommendation is being blindly trusted.

## D3: Node/pnpm toolchain workaround

Decision: use `/opt/node24/bin/node` (v24.22.3) with `corepack enable pnpm` after `corepack prepare pnpm@12.0.0 --activate` to satisfy Design Studio's `engines` field, rather than treating the version mismatch as a stop condition.

Rationale: `docs/phase-0.md`'s stop conditions reserve owner check-ins for things like paid services, real assets, or scope changes — not for an environment setup detail with a working, documented fix. Verified both `node --version` and `pnpm --version` land inside the declared ranges before relying on this for Step B.

## D4: licensing path for the token engine

Decision: extract the token engine as a new MIT-licensed package carrying the ForgeHQ attribution notice forward; do not alter Design Studio's own MIT notice, since the plan does not modify Design Studio's licensed files directly (the Brand Foundation module in Step E is new code in a team-owned path, not an edit to platform-owned files).

Rationale: both source repositories are MIT; combining MIT-licensed code with preserved notices needs no separate clearance. This is a license-compatible choice, not a license decision requiring the owner's sign-off under `AGENTS.md`'s "ask only at irreversible or scope-changing decisions."

## D5: split `state/store.js` at extraction

Decision: extract only the framework-free parts of ForgeHQ's `src/state/store.js` (the `reducer` undo/redo state machine and its helpers) into `packages/token-engine/src/state/historyReducer.js`. Leave out `useProjectStore` (the React hook) and its `localStorage` persistence.

Rationale: `reducer` itself has no React or DOM dependency — only `useProjectStore`'s `useReducer`/`useEffect`/`useRef` wrapping and `loadInitial`'s `localStorage` calls do. Carrying the whole file forward would reintroduce a React dependency into a package whose explicit purpose is to be usable independent of any workspace UI. The existing `store.test.mjs` already tested `reducer` directly (not the hook), so this split required no test rewrites beyond one import path.

## D6: vendor `brand-model` into the Design Studio module rather than installing it

Decision: for the Step E Brand Foundation module, copy `packages/brand-model/src/*.js` into `src/modules/brand-foundation/node/brand-model/` inside the Design Studio checkout, rather than depending on it as an installed package.

Rationale: `itspatmorgan/design-studio` and `no1owns/brand-system-studio` are separate, unrelated Git repositories; there is no npm registry publish step in Phase 0's scope, and no monorepo/workspace link is possible across two independently-cloned repos without additional tooling that wasn't asked for. This is explicitly flagged (in `node/brand-model/PROVENANCE.md` and here) as a Phase 0 shortcut, not a solved problem — a real deployment would need the canonical model published as an installable package so a module can depend on it without copying source. This limitation is carried into `docs/HANDOFF.md` as a concrete requirement for whichever option (A/B/C) is chosen.

## D7: do not patch Design Studio's own test suite

Decision: after finding that adding any team module breaks `src/platform/node/lib/reference-links.test.js` (it hardcodes a glob-pattern expectation that assumes zero team modules exist), leave that test as-is rather than editing it.

Rationale: `AGENTS.md`'s "keep upstream core untouched where possible" and the broader guardrail against unauthorized modification of the reference platform's own code. The failure is fully diagnosed and attributable to the test's own hardcoded assumption (confirmed by comparing actual vs. expected output — the production glob-generation code is correct for a mixed supplied/team module set); it does not indicate a defect in our module or in how we used the documented contract. Recorded honestly in `docs/VALIDATION.md` as 412/413 passing, not reported as "all tests pass."

## D8: change-impact tracks token aliases only, and carries overrides forward as new records

Decision: `packages/change-impact`'s dependency graph (Step G) covers only token `{alias}`
references. It does not (yet) track a deliverable's dependency on `BrandRule`s or `Asset`s.
When a proposed revision is generated for a deliverable that already carries an
`IntentionalOverride`, the override is never mutated in place — a new `IntentionalOverride`
record is created pointing at the new revision's id, with the identical value, and the old
one is left untouched alongside the old (still-approved) revision.

Rationale: the brief's Step G language ("deterministic dependency tracking," "preserving
overrides/approved originals") is satisfied by the token-alias graph alone for Phase 0's
fictional fixture, since every deliverable's only real external dependency in this fixture
is on tokens. Extending the graph to rules/assets is a straightforward generalization of the
same reverse-map-and-walk approach, but building it without a second fixture that actually
exercises rule/asset dependencies would be speculative work ahead of need — flagged in
`packages/change-impact/README.md` and `docs/HANDOFF.md` as a concrete scope gap for whichever
option is chosen, not solved here. Carrying overrides forward as new records (rather than
reusing the old override's id) follows the same immutability discipline as `brand-model`'s
revision lifecycle (D-pattern established for Step D): nothing already approved, including an
approved override, is ever mutated after the fact.

## D9: only one channel gets a fully portable standalone export; the vendored ZIP writer stays text-only

Decision: for Step H's context package, only the landing page is rendered into a fully
self-contained, portable export file (`exports/landing-page.html`, with its logo inlined
as a base64 `data:` URI). The other three deliverables (social, display-ad, email) are
represented as `editable-source` records (`deliverables/*.json`, each containing the
actual `DeliverableRevision` content) but are not separately re-exported as their own
standalone portable files. Separately, the package's ZIP bundling reuses `token-engine`'s
existing ZIP writer as-is (text entries only) rather than extending it for binary
content, so the preview PNG ships alongside the archive instead of inside it.

Rationale: producing a second, third, and fourth self-contained export would exercise
exactly the same technique already proven once (resolve live tokens, inline the one
asset reference) — it would demonstrate repetition, not new capability, and the brief
asks for "at least one real channel-appropriate export." Extending the ZIP writer to
handle binary entries is a small, mechanical change, but Phase 0's guardrail against
"unnecessary dependencies and premature feature development" argues for not building it
until a real need for a mixed text/binary archive exists. Both gaps are recorded in
`packages/portability/README.md` and `docs/HANDOFF.md` as concrete, named scope items for
whichever option is chosen — not silently dropped.
