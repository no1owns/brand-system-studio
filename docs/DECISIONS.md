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

## Phase 1A

## D10: npm workspaces, not pnpm, for the new workspace tooling

Decision: use plain npm workspaces (built into the ambient npm 10.9.9) for the Phase 1A
workspace root, with each package's cross-package dependency expressed as an ordinary
`dependencies`/`devDependencies` entry (`"@brand-system-studio/token-engine": "^0.1.0"`)
resolved by npm into a `node_modules` symlink — not pnpm's `workspace:` protocol, and not
Design Studio's pnpm 12 / Node 24 toolchain.

Rationale: 1A's own text says "choose tooling after inspecting actual manifests." All six
packages are plain ESM (`"type": "module"`) with zero third-party dependencies and already
use Node's built-in test runner — there is nothing pnpm's stricter dependency isolation or
content-addressable store would buy here that npm workspaces doesn't already provide for a
workspace this small. Critically, the phase-1-handoff explicitly says "do not adopt Design
Studio as runtime dependency" — so there's no reason to carry forward Phase 0's D3 toolchain
workaround (`/opt/node24` + corepack-activated pnpm 12.0.0), which existed only to satisfy
Design Studio's own `engines` pin. npm workspaces work with the environment's ambient
toolchain with zero extra setup, which is the more reproducible choice for "reproducible
root commands": `npm install && npm test` needs nothing beyond what's already present.

Each package also gets an explicit `"exports": {".": "./src/index.js"}` field and a
`src/index.js` barrel enumerating its real public API by name (not `export *`, to avoid an
actual collision found while auditing: `token-engine/src/tokens/migrate.js` and
`state/historyReducer.js` both export a binding named `PROJECT_SCHEMA_VERSION`, and
`token-engine`'s own `historyReducer.js` has a `validateProject` whose meaning — validate a
*token project document* — collides in name, though not in purpose, with `brand-model`'s
`validateProject`, which validates a `Project` *entity*; the barrel re-exports the latter as
`validateHistoryProject` to avoid that confusion for any future consumer that imports both).
The `exports` field means a deep import like `@brand-system-studio/token-engine/src/tokens/project.js`
now fails from another workspace package — intentional: it forces every cross-package
reference through the one reviewed, enumerated surface.

**Verified, not assumed:** `npm install` from the repo root created real symlinks under
`node_modules/@brand-system-studio/*` for all six packages; `npm test --workspaces --if-present`
from the root runs all six packages' suites in one command (135/135 passing — see
`docs/VALIDATION.md`'s Phase 1A section).

## D11: extract renderAdapters.js into its own `renderers` package

Decision: move `campaign-fixture/src/renderAdapters.js` into a new package,
`packages/renderers`, unchanged in logic (only its token-engine import switched to the new
barrel). `campaign-fixture` now imports `renderLandingPage`/etc. from `@brand-system-studio/renderers`
instead of a local relative file; so does `portability/src/buildContextPackage.js`.

Rationale: Phase 1A's inventory (`docs/WORKLOG.md`) found this was the one real violation
of "no app imports from tests or generated fixtures" — `renderAdapters.js` isn't actually
fixture data (every value it embeds is a function parameter), but it lived inside the
fixture package, so `portability`'s production `src/` code had to import from a package
named "fixture" to get ordinary rendering logic. `packages/renderers/tests/renderAdapters.test.mjs`
proves the extraction is real, not just organizational: every test builds a generic,
non-Nordlight brand ("Acme Freight"), and the package's `package.json` depends on nothing
but `token-engine` — there is no path, direct or transitive, from `renderers` back to
`campaign-fixture`.

## D12: generalizing change-impact — messaging as a new type, rules as review-only, archives as a missing-reference check

Decision, three parts:

1. **Add `'messaging'` as a fourth `Dependency` type** in `brand-model` (`DEPENDENCY_TYPES`,
   `validateDependency`), alongside the existing `token`/`rule`/`asset`. Bumped
   `SCHEMA_VERSION` to `0.2.0` (additive: every existing `0.1.0`-shaped entity is still
   structurally valid; only the stamped version string itself needs migrating on load —
   the persistence package, `packages/persistence`, owns that). `campaign-fixture`'s four
   deliverables now declare real `messaging` dependencies on the identity fields they
   actually render (`tagline`, `name`, `messagingPillars`) — found by reading
   `renderAdapters.js` directly, not guessed.
2. **Rule hits never auto-regenerate content; they produce a `reviewFlag` instead.**
   `proposeRevisionsForChange` splits each impacted deliverable's hits into rule vs.
   non-rule; `render(...)` is only called when non-rule hits exist. This is the literal
   "rule changes trigger review, not blind layout edits" requirement — rationale: a rule
   is guidance a human evaluates against the actual composition (e.g. "is the mark still
   clear of the busy area in this new crop?"), not a value with one mechanically correct
   substitution the way a token's resolved color is.
3. **"Archives" is interpreted narrowly, as a missing-reference check, not a full archive
   lifecycle.** `findUnresolvableDependencies` reports a declared asset/rule id that
   doesn't resolve against the current entity set. `brand-model` has no archive/soft-delete
   status on any entity today, and inventing one with no real deliverable in this fixture
   ever needing it would be exactly the "premature feature development" `AGENTS.md` warns
   against. This is flagged here and in `packages/change-impact/README.md`'s "Known gaps"
   as a deliberate scope narrowing, not a silent substitution — if a later phase needs real
   archive semantics (e.g. "this asset was retired, and three deliverables still reference
   it"), this function is the natural place to extend, not replace.

Rationale for doing these together: all three came out of the same inventory pass over
`campaign-fixture`'s actual declared dependencies and `renderAdapters.js`'s actual render
inputs — "generalize... where actual consumers exist" (1A) is only honest if the new
consumers are real, which is why `campaign.js`'s `dependsOn` arrays were extended using the
real rule (`rules[0]`, the mandatory logo safe-area rule — the landing page already embeds
that exact logo) and real identity fields, not synthetic ones invented to exercise the code
path.

**Verified:** `packages/change-impact/tests/impact.test.mjs` grew from 5 to 9 tests —
logo replacement (asset type), rule revision (review flag, zero auto-proposals, approved
revision asserted untouched), messaging update (new tagline reaches all four deliverables'
proposed content), and missing-reference detection. All 9 pass; the four pre-existing
Phase 0 tests pass unchanged in behavior (only their `proposeRevisionsForChange(...)` call
sites were updated to destructure `{ proposals }` from the now `{ proposals, reviewFlags }`
return shape). `campaign-fixture`'s own test suite (6/6) and `portability`'s (5/5) both
still pass against the extended `dependsOn` arrays and the `brand-model` `0.2.0` schema
bump with zero changes to their own assertions.

## D13: a second real ApplicationSystem, and where rule-inheritance resolution lives

Decision: add a second `ApplicationSystem` to the Nordlight fixture — "Programmatic
Display," with an exception on `rules[2]` (the light-theme *preference* rule, whose own
text already carves out "an out-of-home or dark-environment placement" — a 300x250 banner
inside an ad network's dark template is exactly that). The existing single campaign (which
already includes the `display-ad` deliverable) is now associated with this system via
`Campaign.applicationSystemId`. The rule-inheritance/exception resolution logic itself
(`effectiveRulesForSystem`) lives in `brand-model`, not `campaign-fixture` or
`change-impact` — it's a pure function of `(rules, system)`, with no dependency on tokens,
rendering, or any fixture, so it belongs with the domain model that defines
`ApplicationSystem` and `BrandRule` in the first place.

Rationale: 1A asks for "different channel constraints," and `rules[2]`'s own wording gives
Programmatic Display a *different, textually justified* exception from Paid Social's
(`rules[1]`, a type-scale rule) — not an arbitrary second exception invented just to hit a
count. Attaching the existing campaign (rather than building a second one) keeps "existing
four campaign outputs" (1A's own instruction) literally true while still giving the new
system a real consumer: the display-ad deliverable's own `IntentionalOverride` (content
level) and the system's rule exception (policy level) now both independently justify the
same real-world deviation — two distinct mechanisms in the model, deliberately exercised
together rather than one standing in for the other.

**Verified:** `brand-model/tests/applicationSystems.test.mjs` (new, 4 tests) proves, with a
synthetic 3-rule/2-system fixture: full inheritance when a system has no exceptions; an
exception overriding exactly the one named rule and no others on the same system; the
critical non-leak case — two sibling systems' own exceptions never appear on each other's
effective rules; and a stale exception referencing a nonexistent rule id is ignored, not an
error. `campaign-fixture/tests/campaign.test.mjs` repeats the non-leak proof against the
*real* fixture's two real systems (not just the synthetic one), and asserts
`campaign.applicationSystemId` is wired correctly. All pre-existing suites
(`campaign-fixture` 6→7, `brand-model` 18→22) pass unchanged in their prior assertions.

## D14: persistence — file-level atomicity + per-record optimistic concurrency, not a database

Decision: `packages/persistence`'s `createLocalFileStore(root)` persists one JSON file per
entity (`<root>/entities/<kind>/<id>.json`), each written via the write-to-temp-then-rename
pattern for atomicity, with a `rev` counter per record checked via `put(entity, {
expectedRev })` for conflict detection — not a single database file, not a write-ahead log,
not file locking across processes.

Rationale:
- **One file per entity** keeps every write's atomicity question local to that one
  `rename()` call — no risk of a crash leaving a shared index file and a data file
  disagreeing, which a single-file-database approach would have to solve separately (e.g.
  with its own WAL). The cost is a real one, named in the README's "Known gaps": no
  locking across processes, so two processes writing the same store concurrently could
  race past the logical `expectedRev` check at the filesystem level. Out of scope for
  Phase 1A's local, single-session usage; flagged for whoever builds on this if a
  multi-process scenario becomes real.
- **`expectedRev`, not a timestamp or hash**, for conflict detection: a monotonic per-id
  counter the store itself owns is simpler to reason about and test than comparing
  wall-clock timestamps (clock skew) or content hashes (a no-op write would hash-collide
  with itself, which isn't actually a conflict). This mirrors the same "approved revisions
  never mutate, a would-be conflicting write is rejected rather than silently applied"
  discipline `brand-model`'s own lifecycle already uses, just at the storage layer instead
  of the domain layer.
- **Migration only on read, never on write.** `put()` refuses a stale-`schemaVersion`
  entity outright rather than silently upgrading it — a caller passing old-shaped data is
  almost always a bug (wrong package version, a stale in-memory object), and silently
  fixing it up would hide that. Migration only runs when reading data that was genuinely
  written earlier, by an earlier version of this same package — tested against the real
  `0.1.0 → 0.2.0` migration from D12, not an invented one.
- **Export/import's atomicity is "validate everything first," not a transaction.** True
  multi-file transactional import (so a crash mid-import rolls back cleanly) would need a
  write-ahead log or similar — real infrastructure for a Phase 1A proof-of-concept.
  Validating the entire bundle before writing any of it catches the common failure mode (a
  corrupt or invalid bundle) without that infrastructure, and the gap is named explicitly
  in the README rather than quietly assumed away.

**Verified:** `packages/persistence/tests/localFileStore.test.mjs`, 12 tests: contract
shape check; put/get/list round-trip; schema-validation rejection; stale-schemaVersion
rejection; conflict detection (both the collision and the correct-rev success case); a
stray `.tmp-*` file proven invisible to `list()`; migration-on-read against the real
0.1.0→0.2.0 case; `safeAssetPath` rejecting traversal/absolute/empty paths while accepting
a real relative one; asset file round-trip plus a live traversal-rejection call through the
store itself; `list()` surviving one corrupted record while still returning every other
valid one; export→import round-trip into a fresh store; and import correctly leaving a
target store completely untouched when the bundle contains one corrupted entity. All 12
pass. Full workspace: 156/156.

## D15: reaching the real DTCG spec via its source repo, not its docs site; fixing one bug, documenting the rest

Decision: when `tr.designtokens.org` and `design-tokens.github.io` both failed DNS
resolution again this session (confirmed via a `web-fetch` agent, same failure as Phase 0),
instead of re-reporting the same "couldn't verify" limitation, clone the spec's own GitHub
source repository (`design-tokens/community-group` — public, read-accessible through this
session's git proxy with no credentials, confirmed via `add_repo`) and read the actual
current spec markdown + JSON Schema directly from `technical-reports/format/`,
`technical-reports/color/`, and `schemas/src/2025.10/format.json`.

Of the gaps found comparing `token-engine`'s `TOKEN_TYPES` against that text, exactly one
was fixed: the `none` keyword in a color's `components` array (previously rejected
outright; the spec explicitly permits it as CSS Color 4's "missing component" keyword).
Everything else found (missing `cubicBezier`/`duration`/`gradient`/`transition`/
`strokeStyle` types; no `$ref`/`$extends`/`$root`/`$deprecated`/`$schema` support;
blanket-not-per-colorSpace component range checking; an ambiguous-but-flagged reading of
typography's `letterSpacing` requiredness) was documented in `docs/VALIDATION.md`, not
fixed.

Rationale for fixing exactly one: the `none`-keyword gap is a genuine **bug** — it rejects
spec-valid data the app might legitimately need to accept (e.g. importing a real DTCG file
using `none`), and the fix is a three-line, zero-risk change to one `check()` function with
a direct test. Every other gap is a **missing feature** — a new token type's full
validation+serialization story, or a second, parallel alias-resolution mechanism
(`$ref`/JSON Pointer) alongside the existing curly-brace one — real, separable scope that
no current fixture, deliverable, or package in this repo actually needs. Building any of
them now, with no real consumer, is exactly the premature feature development `AGENTS.md`
warns against. Naming each one specifically (not vaguely) in `docs/VALIDATION.md` means a
later phase doesn't have to re-derive this comparison from scratch if one of these becomes
genuinely needed.

**Verified:** `packages/token-engine/tests/tokens.test.mjs` gained one test (97/97 passing,
up from 96/96), proving both the `none`-keyword acceptance and that genuinely invalid data
is still rejected. Full workspace: 157/157 (156 + 1).

