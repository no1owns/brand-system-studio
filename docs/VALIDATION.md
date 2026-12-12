# Validation

Actual commands run and their actual results. A step not listed here was not run, and nothing below is claimed without having been executed in this environment.

## Step B: Design Studio (v0.6.1) reference baseline

Environment: `/opt/node24/bin/node` (v24.22.3) on `PATH`, with `pnpm` resolved to v12.0.0 via `corepack enable pnpm` (see `docs/WORKLOG.md` Step A toolchain note). Working tree: a clean shallow clone of `itspatmorgan/design-studio` at tag `v0.6.1` / commit `c4141684cb8284d28e727d552ae6f31b31b38b52`.

| Command | Result |
| --- | --- |
| `pnpm install` | Succeeded. Resolved and installed the full workspace (React 19.3, Vite 8.3.1, TypeScript 6.0.3, Tailwind 4, Biome, Playwright 1.62.1, Excalidraw patch, etc.) in 3s, no errors. |
| `pnpm check` (`check-modules.js` + `check-scope.js --worktree`) | Passed. Output: `[modules] 11 module(s) (canvas, contributors, diagrams, dialkit, document, documentation, onboarding, prototypes, systems, text, view), 6 of them file types, and 2 design system(s) (marketing, product), all well formed`. |
| `pnpm typecheck` (`typecheck.js`) | Passed, no output (clean). |
| `pnpm test` (`node src/platform/node/check/test.js`) | Passed: **413 tests, 413 pass, 0 fail, 0 cancelled, 0 skipped**, 16.2s. |
| `pnpm build` (manifest build + `check-modules.js` + `check-scope.js --worktree` + `typecheck` + `vite build`) | Succeeded, built in 6.72s. One advisory only (not an error): several chunks exceed Vite's 500 kB minified-size warning threshold (largest is a locale/theme chunk at ~1.8 MB minified / ~745 kB gzip) — a code-splitting suggestion, not a build failure. |

**Conclusion:** the documented upstream baseline is fully reproducible in this environment once the Node 24 / pnpm 12 toolchain is in place. No upstream modification was needed to get a clean install/check/typecheck/test/build cycle. This baseline will be re-run after Step E adds the Brand Foundation module, to confirm the addition doesn't regress it.

## Step C: token engine extraction

Extracted `no1owns/ForgeHQ`'s `projects/brand-system-studio/source/src/{tokens,export}` verbatim, plus the framework-free parts of `src/state/store.js` (see `docs/DECISIONS.md` D5), into `packages/token-engine/` in this repo, along with the full existing `tests/*.test.mjs` suite (one import path updated to match the new file layout — see `packages/token-engine/NOTICE.md`).

| Command | Result |
| --- | --- |
| `node --test tests/*.test.mjs` (run from `packages/token-engine/`, plain Node, no toolchain pin needed — this package has no `engines` requirement) | **96 tests, 96 pass, 0 fail**, 235ms. Exact match to the pre-extraction count. |

**DTCG structural check:** generated a sample export (`exportThemeTokens(buildSystem(SEED_PRESETS.editorial), 'light')`) and inspected its shape directly: group-level `$type` inheritance, `$value` on every token, and the extended `color` value object (`colorSpace`, `components`, `alpha`, `hex`) match the published DTCG token structure. This was a direct-inspection check, not a run through an external DTCG consumer (Figma, Tokens Studio) or an automated schema validator — so, per this repo's `AGENTS.md` guardrail against claiming unverified integrations, the result is recorded as **"structurally DTCG-shaped; Figma/Tokens Studio compatibility not verified,"** not as confirmed tool interoperability.

**Not carried forward:** `useProjectStore` (React hook) and its `localStorage` persistence, and the UI components (`TokenStyleSheet.jsx`, `ExportDialog.jsx`) — intentionally left out of the canonical engine package; see `docs/DECISIONS.md` D5.

## Step D: canonical brand data model

Built `packages/brand-model/`: versioned schemas, stable ids, and an immutability-enforcing lifecycle for Brand, Brand version, Asset, Brand rule, Application system, Project, Campaign, Deliverable, Deliverable revision, Approval, and Intentional override.

| Command | Result |
| --- | --- |
| `node --test tests/*.test.mjs` (run from `packages/brand-model/`) | **18 tests, 18 pass, 0 fail**, ~60ms. |

The lifecycle tests directly verify the "approved revisions are immutable" guarantee: `tests/lifecycle.test.mjs` takes a byte-for-byte snapshot of an approved `brandversion`/`deliverablerevision` before calling `reviseBrandVersion`/`reviseDeliverableRevision`, then asserts the original is unchanged and the new object is a distinct, unapproved successor linked by `supersedes`. A three-revision chain test confirms every earlier approved revision stays addressable and untouched after two further rounds of revise/approve.

## Step E: Brand Foundation workspace module

Built a module in a local `itspatmorgan/design-studio` v0.6.1 checkout using the documented extension mechanism (`pnpm studio create-module`), wired to this repo's own `packages/brand-model`. Snapshot kept at `experiments/design-studio-brand-foundation-module/` (see its `NOTE.md`).

| Command | Result |
| --- | --- |
| `pnpm join --yes` | Required before `create-module` would run — a brand-new personal-mode studio has `admins: []`, and the CLI refuses shared config changes without a registered contributor. Not documented as a prerequisite in `modules.md`'s own command list, but straightforward once the error message pointed at it. |
| `pnpm studio create-module brand-foundation --yes` | Scaffolded `module.ts`, `app.tsx`, `README.md`, `skills/use-brand-foundation/SKILL.md`, and registered it in `studio.config.json`, as documented. |
| `pnpm check` (module added, `build.ts`/`server.ts`/`contribution.ts` written, data wired) | **Passed** — `12 module(s) ... all well formed`, after one real failure (below) was fixed by removing an unnecessary `sourceFiles()` declaration. |
| `pnpm typecheck` | Passed, clean. |
| `pnpm build` | Succeeded, 7.43s, same single benign chunk-size advisory as the Step B baseline. |
| `pnpm test` (full suite, module enabled) | **412/413 pass.** The one failure is a pre-existing upstream test gap, not a bug introduced here — see "Finding" below. |
| Live browser check (Playwright against `pnpm dev`) | Loaded `/brand-foundation`: page renders the canonical brand's name, tagline, voice, and messaging pillars read via `contribution()`/`useManifest()` — not module-local state. Clicked "Approve this version"; the server route ran the brand-model's `approveBrandVersion` and the page updated to show status `approved`. Confirmed on disk: `data/brand.json`'s `version.status` is `approved` with a real `approval` id. |
| `pnpm studio disable brand-foundation --yes`, then `pnpm check` | Module turned off; `data/brand.json` (still `approved`) untouched; `pnpm check` still passes with it disabled — the platform's "off never breaks the studio" and "content survives" guarantees held in this concrete case. |
| `pnpm studio enable brand-foundation --yes`, then a fresh Playwright load of `/brand-foundation` | Module re-enabled; the page loaded showing the same approved data — not just a file-presence check, an actual re-render in the browser. |

**Finding — declaring `sourceFiles()` broke two upstream tests.** The first draft of `build.ts` declared `sourceFiles()` (to expose `data/brand.json` through the Documentation module's generic editor). That broke `src/platform/node/lib/source-permissions.test.js` (a documentation-sources allowlist test hardcodes an exact file list for this repo) and `src/platform/node/lib/reference-links.test.js` (a glob-pattern test hardcodes `/platform/modules/${id}/*.md` for *every* enabled module). The second one is a genuine upstream test gap, not something our module got wrong: a team-root module (`src/modules/<id>/`) correctly produces a `/modules/${id}/*.md` glob (as opposed to a supplied module's `/platform/modules/${id}/*.md`), and the real `globs()` output reflects that correctly — the test's hardcoded expectation simply never accounted for a team module existing, likely because the starter ships with zero team modules by default and nobody had added one to this exact test run before. Fix applied on our side: removed `sourceFiles()` (not needed for this module's actual design — it edits its data through its own page and server route, not the generic source editor), which resolved the first failure. The second (`reference-links.test.js`) is **left unfixed**, per "keep upstream core untouched where possible" — it is an upstream test fragility, surfaced for the first time by adding any team module at all, not a defect in this module or in our usage of the documented contract. After the `sourceFiles()` removal, the suite is 412/413, with the one failure fully explained and attributable to upstream, not silently passed over.

## Step F: fictional brand and campaign

Built `packages/campaign-fixture/`: a fictional B2B brand ("Nordlight Systems," invented for this check — no real brand or client involved) and one launch campaign with four deliverables (landing page, organic social graphic, programmatic display ad, email), on top of `token-engine` and `brand-model`.

| Command | Result |
| --- | --- |
| `node --test tests/*.test.mjs` (run from `packages/campaign-fixture/`) | **6 tests, 6 pass, 0 fail.** |
| `node scripts/generate.mjs` | Wrote `fixtures/output/{landing-page.html, social.svg, display-ad.html, email.html, campaign.json}`. |

**"Shared references, not copied values" — directly tested, not just asserted in prose:** one test builds the brand, records the live resolved action color, mutates the underlying token afterward, re-renders the landing page, and asserts the new output contains the new color and no longer contains the old one. Another confirms the display ad's two recorded `IntentionalOverride`s are both present in its rendered HTML and genuinely different from the brand's unmodified defaults (not a coincidental match).

**Visual check, not just code inspection:** rendered `landing-page.html` and `display-ad.html` in a real headless browser (Playwright, against the actual Design Studio checkout's installed Playwright + the environment's pinned Chromium) and sent screenshots directly to the user. The display ad correctly shows its near-black override background with light text; the landing page shows the brand's light theme, the resolved heading typography (Fraunces), and the logo.

**One fixed issue, logged for Step H:** the landing page's rendered HTML initially referenced the logo by its canonical repo-relative path (correct for the stored `Asset.fileRef`, but unresolvable when the HTML is opened directly from disk). `generate.mjs` now copies the asset alongside its preview output and rewrites that one reference *in the preview copy only*, with an explicit comment that this is a preview convenience, not what a real export adapter does — Step H's actual export package needs to solve this properly (asset copying/rewriting), not paper over it with a one-off script hack.

## Step G: deterministic change-impact — the central Phase 0 acceptance test

Built `packages/change-impact/`: a deterministic (not AI-inferred) token-alias dependency
graph over the Step F campaign fixture, walking from a changed token to the deliverables
that actually depend on it, and proposing new revisions that preserve approved originals
and intentional overrides exactly.

| Command | Result |
| --- | --- |
| `node --test tests/*.test.mjs` (run from `packages/change-impact/`) | **5 tests, 5 pass, 0 fail**, ~81ms. |
| `node scripts/demo.mjs` | Produced the human-readable report quoted below, run live, not fabricated. |

**Test coverage, not just the demo:**
1. Alias-chain walk correctness — `transitivelyAffected` on a synthetic graph reaches every
   transitive dependent, not just direct ones.
2. **Selective impact (negative case):** changing `semantic.color.surface.default` affects
   landing-page/social/email but correctly **excludes** display-ad, because display-ad's
   approved revision records an `IntentionalOverride` for that exact field — the override,
   not the live token, is authoritative there. This is the key proof that impact detection
   respects overrides rather than blindly propagating every alias change.
3. **Approved-original preservation:** a byte-for-byte snapshot of an approved
   `DeliverableRevision` taken before `proposeRevisionsForChange` runs is asserted identical
   afterward — proposing never mutates what's already approved.
4. **Override preservation through impact:** changing `primitive.color.brand.600` (the source
   of `semantic.color.action.primary`) impacts **all four** deliverables, including
   display-ad — because the button/action color isn't the overridden field. The test asserts
   display-ad's *new* proposed revision picks up the new action color while its two recorded
   overrides (`surface.default`, `text.primary`) are carried forward as new override records
   with the exact same values, never mutated or dropped.
5. **Unrelated-change negative case:** changing a token only one deliverable actually declares
   affects only that one deliverable, not the other three.

**Actual `node scripts/demo.mjs` output** (changing `primitive.color.brand.600`, the brand's
primary action color, from `#b64e32` to `#222299`):

```
Change: primitive.color.brand.600 -> #222299 (this is the brand's primary action color, #b64e32 before the change)

Tokens transitively affected: primitive.color.brand.600, semantic.color.action.primary, component.button.primary.background, component.button.primary.border, component.input.borderFocus

Impacted deliverables (4 of 4):
  - landing-page (Launch landing page) — via semantic.color.action.primary
  - social (Organic social announcement graphic) — via semantic.color.action.primary
  - display-ad (Programmatic display ad (300x250)) — via semantic.color.action.primary
  - email (Launch announcement email) — via semantic.color.action.primary

Proposed revisions (awaiting review — nothing auto-approved):
  - landing-page: deliverablerevision_531efb8c-... (approved) -> deliverablerevision_80241fed-... (proposed)
    approved original deliverablerevision_531efb8c-... is untouched and still addressable.
  - social: deliverablerevision_95cfcda5-... (approved) -> deliverablerevision_64ade53f-... (proposed)
    approved original deliverablerevision_95cfcda5-... is untouched and still addressable.
  - display-ad: deliverablerevision_398ac7d9-... (approved) -> deliverablerevision_15b79932-... (proposed)
    carries forward 2 intentional override(s), unchanged: semantic.color.surface.default=#0a0a0a, semantic.color.text.primary=#f5f5f5
    approved original deliverablerevision_398ac7d9-... is untouched and still addressable.
  - email: deliverablerevision_4b37b902-... (approved) -> deliverablerevision_06cedfdb-... (proposed)
    approved original deliverablerevision_4b37b902-... is untouched and still addressable.
```

(IDs truncated here for readability; the real output has full UUIDs and will differ run to
run since `createId` generates fresh UUIDs each run — the structure and the override-preservation
line are what matter, and are identical on every run.)

**What this demonstrates, directly against the brief's Step G requirement:** a single changed
primitive token is traced, by pure graph traversal, to every deliverable that depends on it;
deliverables with a conflicting intentional override are neither silently overwritten nor
silently skipped — their override is preserved and explicitly reported; every approved
original remains addressable and untouched; and the proposed revisions are inspectable
output, not an auto-applied mutation.

**Known gap**, carried to `docs/HANDOFF.md`: this only tracks token-alias dependencies.
Tracking `BrandRule`/`Asset` dependencies (e.g. "this deliverable uses this logo asset")
is not implemented in Phase 0 — see `packages/change-impact/README.md`.

## Step H: portability — a self-describing context package and a real channel export

Built `packages/portability/`: assembles the Step F fictional brand + campaign into one
self-describing package (tokens, identity/messaging, rules, asset manifest, campaign
brief, per-deliverable manifests, dependency/schema versions, agent-readable
instructions) plus one real, genuinely portable channel export.

| Command | Result |
| --- | --- |
| `node --test tests/*.test.mjs` (run from `packages/portability/`) | **5 tests, 5 pass, 0 fail**, ~77ms. |
| `node scripts/generate.mjs` | Wrote `fixtures/output/package/{manifest.json, identity.json, tokens.json, tokens.css, rules.json, assets-manifest.json, campaign-brief.json, deliverables/{landing-page,social,display-ad,email}.json, exports/landing-page.html, AGENTS.md, README.md}` and `fixtures/output/nordlight-context-package.zip` (48,519 bytes, 14 text entries). |
| Screenshot of `exports/landing-page.html`, via Playwright against the actual Design Studio checkout's pinned browser (same method as Step F) | Confirmed the self-contained export — logo inlined as a base64 `data:` URI, no relative file path — renders correctly: logo, heading typography, messaging pillars, and the action-color button all present. Screenshot sent to the user. |

**Four kinds, each with real content, not just a label:**
- **`editable-source`** — `identity.json`, `tokens.json` (a real DTCG export via `token-engine`'s existing `exportThemeTokens`, not hand-typed), `rules.json`, `assets-manifest.json`, `campaign-brief.json`, `deliverables/*.json` (each one the actual `Deliverable` + current `DeliverableRevision` + its `IntentionalOverride`s, serialized — not a re-authored summary).
- **`rendered`** — `tokens.css` (from `token-engine`'s existing CSS exporter) and `exports/landing-page.html` (from `campaign-fixture`'s `renderDeliverable()`, the same dispatcher Step G calls — proven in `tests/contextPackage.test.mjs` to change when the underlying token changes, same "mutate and re-render" proof pattern as Step F/G).
- **`preview`** — `exports/landing-page-preview.png`, generated separately (needs a real browser), explicitly labeled "human review only, not a deliverable."
- **`instructions`** — `AGENTS.md` and `README.md`, telling a consumer (human or agent) how to read the rest, and pointing at `manifest.json`'s `productionReady: false` field before using anything here outside a review context.

**Explicitly not claimed:** `manifest.json`'s `productionReady` field is `false` for every
package this tool generates, with a `productionReadyNote` naming what hasn't been
validated (no accessibility audit beyond Step C's single contrast check, no cross-client
email testing, no real brand assets).

**Verified by test, not just asserted in prose:**
1. `manifest.json` lists a file of every kind (`editable-source`/`rendered`/`preview`/`instructions`/`manifest`) and defines what each kind means.
2. `tokens.json` is a structurally real DTCG export (`primitive`/`semantic`/`component` groups present, with the actual alias reference `semantic.color.action.primary.$value === '{primitive.color.brand.600}'`), not hand-typed JSON.
3. `deliverables/display-ad.json` preserves both recorded `IntentionalOverride`s with their exact values and reasons.
4. `exports/landing-page.html` is self-contained (asserted: contains an inlined `data:image/svg+xml;base64,` logo, does **not** contain the repo-relative asset path) and genuinely re-renders when the underlying brand token changes (mutate `primitive.color.brand.600`, rebuild the package, assert the new hex appears and the old one doesn't).
5. The full file set round-trips through a real ZIP archive (End-Of-Central-Directory signature check, entry count matches file count).

**Known gaps**, carried to `docs/HANDOFF.md`: only the landing page was made into a fully
portable standalone export (the other three channels' content lives in their
`deliverables/*.json` editable-source records, not as separately-exported standalone
files); the vendored ZIP writer is text-only, so the preview PNG ships alongside the
archive rather than inside it; no package integrity/checksum mechanism exists yet.

# Phase 1A

## Workspace consolidation (D10, D11)

| Command | Result |
| --- | --- |
| `npm install` (repo root, first run — no root `package.json`/`node_modules` existed before) | Created `node_modules/@brand-system-studio/{token-engine,brand-model,renderers,campaign-fixture,change-impact,portability}` as real symlinks to each `packages/*` directory. `package-lock.json` generated and committed. |
| `npm test --workspaces --if-present` (repo root, one command) | Runs all six packages' `test` scripts in sequence. **135/135 pass**: token-engine 96, brand-model 18, campaign-fixture 6, change-impact 5, portability 5, renderers 5 (new). |
| `node --test tests/*.test.mjs` run individually in each of the six package directories (same command, same counts) | Confirms the root command isn't hiding a per-package resolution difference — each package resolves its own workspace dependencies identically whether run from its own directory or orchestrated from the root. |

**What actually changed, concretely:**
- Every package gained a `src/index.js` barrel and an `"exports": {".": "./src/index.js"}` field — a deep import like `@brand-system-studio/token-engine/src/tokens/project.js` now genuinely fails from another workspace package (verified: this is how the refactor caught every remaining relative cross-package import — each one had to be rewritten to a barrel import or the package wouldn't resolve under `npm test`).
- `packages/renderers` is new (extracted from `campaign-fixture`, D11). `campaign-fixture` and `portability` both now import `renderDeliverable`/etc. from it instead of from `campaign-fixture/src/renderAdapters.js`, which no longer exists.
- Every `package.json`'s `dependencies`/`devDependencies` now reflects the *real* import graph found in Phase 1A's inventory (`docs/WORKLOG.md`): e.g. `change-impact`'s `dependencies` lists only `token-engine`+`brand-model` (what its `src/` actually imports), with `campaign-fixture`+`renderers` in `devDependencies` (only its `scripts/`+`tests/` touch them) — this distinction is not cosmetic, it's the literal boundary the inventory grep found.

**Test count accounting:** 130 (Phase 0 final) → 135 (Phase 1A so far) = +5, all from `packages/renderers/tests/renderAdapters.test.mjs`, the new dedicated test suite proving the extracted renderer works against a generic, non-Nordlight brand. No existing test was deleted, skipped, or weakened to make the refactor pass — every one of the original 130 still runs, now via its package's updated (but behavior-identical) import paths.

## Generalized change-impact (D12): rule/asset/messaging, not just tokens

| Command | Result |
| --- | --- |
| `node --test tests/*.test.mjs` (`packages/change-impact/`) | **9 tests, 9 pass, 0 fail** (5 original + 4 new). |
| `node scripts/demo.mjs` | Ran live; output quoted below, not fabricated. |
| `node --test tests/*.test.mjs` (`packages/campaign-fixture/`), re-run after extending `dependsOn` and bumping `brand-model` to schema `0.2.0` | **6/6 pass**, unchanged assertions — the extended fixture is still fully valid. |
| `node --test tests/*.test.mjs` (`packages/brand-model/`), re-run after the schema bump | **18/18 pass.** |
| `node --test tests/*.test.mjs` (`packages/portability/`), re-run (consumes `campaign-fixture`) | **5/5 pass.** |

**The four new tests, what each actually proves:**
1. *Logo replacement (asset type)* — `changedAssetIds: [logo.id]` impacts only `landing-page` (the one deliverable that embeds the logo); passing a new `logoRef` through `proposeRevisionsForChange` produces a proposed revision whose HTML contains the new file path and not the old one.
2. *Rule revision* — `changedRuleIds: [logoSafeAreaRule.id]` impacts only `landing-page` (the one deliverable declaring that rule dependency); `proposeRevisionsForChange` returns **zero** content proposals and **one** `reviewFlag`; the flagged deliverable's revision is asserted `deepEqual` to the original — not even a draft gets created.
3. *Messaging update* — `changedMessagingFields: ['tagline']` impacts all four deliverables (each declares a `messaging` dependency on `tagline`); passing an updated `identity` object through produces proposals whose rendered content contains the new tagline text and not the old one.
4. *Missing reference* — a synthetic deliverable with one real asset id and one freshly-`createId`'d (never-registered) asset id correctly flags only the fake one via `findUnresolvableDependencies`, without throwing; a deliverable with every reference intact reports nothing.

**Actual `node scripts/demo.mjs` output, rule-revision section** (the brand's existing token-change scenario from Phase 0 runs first, unchanged; this is the new section appended after it):

```
--- Phase 1A: rule revision (reviewed, not auto-regenerated) ---

Change: brandrule brandrule_d6e89c21-08e3-4ee2-8a33-ca630c30705a revised — "Never place the primary mark over a busy photograph without a solid-color safe area behind it."

Auto-generated content proposals: 0 (a rule change never produces one — there is nothing mechanical to resolve)
  - landing-page flagged for REVIEW (not regenerated): rule change requires human review, not an automatic re-render
```

**What this demonstrates, directly against 1A's requirement:** "rule changes trigger review, not blind layout edits" is not a special-cased `if` statement bolted onto the output — `proposeRevisionsForChange` only calls the injected `render(...)` function when a deliverable has at least one *non*-rule hit, so a rule-only impact structurally cannot produce auto-regenerated content; the review flag is the only output. The `findUnresolvableDependencies` test is Phase 1A's (narrower, documented — see D12) interpretation of the "archives" requirement, since `brand-model` has no archive/soft-delete lifecycle yet.

## Second application system with tested inheritance/exceptions (D13)

| Command | Result |
| --- | --- |
| `node --test tests/*.test.mjs` (`packages/brand-model/`) | **22/22 pass** (18 original + 4 new, `tests/applicationSystems.test.mjs`). |
| `node --test tests/*.test.mjs` (`packages/campaign-fixture/`) | **7/7 pass** (6 original + 1 new, the real-fixture non-leak proof). |
| `node scripts/generate.mjs` (`packages/campaign-fixture/`), re-run after wiring `campaign.applicationSystemId` | Still writes all four deliverable outputs + `campaign.json` with no errors. |

**What was added:** a second real `ApplicationSystem`, "Programmatic Display," on the same
Nordlight brand as the existing "Paid Social" system, with its own distinct rule exception
(`rules[2]`, the light-theme preference rule — its own text exempts "an out-of-home or
dark-environment placement," which a display ad inside an ad network's dark template
genuinely is). `brand-model/src/applicationSystems.js`'s new `effectiveRulesForSystem(rules, system)`
resolves a system's inherited vs. excepted rules; the existing campaign (still exactly the
same four deliverables — nothing restructured) is now associated with Programmatic Display
via `Campaign.applicationSystemId`, since it includes the `display-ad` deliverable.

**The critical "no leak" proof, run twice, at two levels:**
1. `brand-model/tests/applicationSystems.test.mjs`, against a synthetic 3-rule/2-system
   fixture built just for the test: System A's exception on Rule A does not appear when
   querying System B's effective rules, and vice versa; a rule with zero exceptions is
   inherited untouched by both.
2. `campaign-fixture/tests/campaign.test.mjs`, against the *real* fixture's two real
   systems: Paid Social's exception (`rules[1]`) does not appear in Programmatic Display's
   effective rules, and Programmatic Display's exception (`rules[2]`) does not appear in
   Paid Social's — both systems fully inherit the one mandatory rule (`rules[0]`), since
   neither declares an exception to it.

Both levels pass, giving the non-leak guarantee direct unit coverage (isolated from any
fixture specifics) and direct integration coverage (against the actual brand data the rest
of Phase 0/1A's deliverables are built on).

## Persistence contract and local file-backed store (D14)

| Command | Result |
| --- | --- |
| `node --test tests/*.test.mjs` (`packages/persistence/`) | **12 tests, 12 pass, 0 fail.** |
| `npm install` (repo root, re-run after adding the package) | `node_modules/@brand-system-studio/persistence` symlinked automatically (no root `package.json` change needed — `workspaces: ["packages/*"]` already covers it). |

**What each test actually proves, concretely, not just "a store exists":**
- **Contract conformance:** `assertImplementsContract` passes for the real store, throws
  `TypeError` naming the missing method(s) for a bare `{}`.
- **Round-trip:** a real `brand-model` `Brand` entity, written then read back, is
  `deepEqual` to the original.
- **Validation:** a structurally invalid entity (bad id shape, bad date) is rejected by
  `put()`, and confirmed to have written nothing (`list()` stays empty).
- **Stale-schema rejection:** an entity stamped `schemaVersion: '0.1.0'` is rejected by
  `put()` outright — migration is a read-time concern only, never silent on write.
- **Conflict detection:** two writes both claiming `expectedRev: null` for the same id —
  the second is rejected with `{ conflict: true, currentRev: 1 }`; the correct
  `expectedRev: 1` then succeeds and advances to `rev: 2`.
- **Atomicity:** a genuinely invalid `.tmp-*` file manually placed in a records directory
  is never returned by `list()` — confirming the store only ever reads finalized,
  renamed-into-place files.
- **Migration on read:** a record manually written in the store's own on-disk envelope
  with `schemaVersion: '0.1.0'` (simulating data from before the real D12 schema bump) is
  returned by `get()` already migrated to the current `SCHEMA_VERSION`, with its other
  fields untouched.
- **Safe asset paths:** `safeAssetPath` rejects `'../../../etc/passwd'`, an absolute path,
  and an empty string — all via `UnsafePathError`, not a silent no-op — while accepting a
  real relative path; the store's own `putAssetFile`/`getAssetFile` round-trip real bytes
  and reject a live traversal attempt the same way.
- **Partial-corruption recovery:** with two valid records on disk, one is overwritten with
  garbage bytes directly (bypassing the store API, simulating real corruption). `get()` on
  that id reports `{ corrupted: true }`; `list()` for the same kind still returns the other
  valid record and reports the corrupted one separately in `errors` — it does not throw and
  does not silently drop the whole kind.
- **Export/import round trip:** two entities exported to a directory, then imported into a
  completely fresh store, land with matching content (`deepEqual` on the set of names).
- **Bundle validation before any write:** an exported bundle with one entity file corrupted
  is rejected by `importFromDirectory`, and the target store is confirmed to have received
  *nothing* from it — not a partial import.

**Root regression, full workspace, after adding this seventh package:**

```
brand-model: 22  campaign-fixture: 7  change-impact: 9  persistence: 12
portability: 5  renderers: 5  token-engine: 96
```
**Total: 156/156**, via the one root command `npm test`.

## DTCG shape vs. the real published spec (D15)

Phase 0 could not reach the published DTCG Format Module spec text from this environment
(outbound network access to `designtokens.org`/`design-tokens.github.io` is blocked — both
hostnames fail DNS resolution, confirmed again via a `web-fetch` agent this session) and
flagged the `color` `$value` shape as the one real unverified assumption. Phase 1A reached
the spec a different way: `git clone`d the spec's own source repository,
`design-tokens/community-group` (public GitHub repo, read access via this session's git
proxy — `add_repo` confirmed no credentials needed), and read the actual current spec
source directly:

- `technical-reports/format/{design-token,aliases,groups,types}.md`
- `technical-reports/format/composite-types.md`
- `technical-reports/color/color-type.md`
- `schemas/src/2025.10/format.json` (the formal JSON Schema)

This is the "2025.10" draft — the same version token-engine's own code comments already
named as the target, now actually checked against, not assumed.

### Confirmed exactly correct

| Area | Spec says | token-engine | Match |
| --- | --- | --- | --- |
| Color `$value` shape | `{colorSpace, components, alpha?, hex?}` (color-type.md "Format") | Same, in `TOKEN_TYPES.color` | ✅ exact |
| Dimension `$value` | `{value: number, unit: "px"\|"rem"}` | Same | ✅ exact |
| fontFamily `$value` | string or array of strings | Same | ✅ exact |
| fontWeight `$value` | number [1,1000] or one of 18 named keyword aliases (exact list given in a table) | Same 18 keywords, verified one-for-one against the spec's table | ✅ exact |
| number `$value` | plain JSON number | Same | ✅ exact |
| Alias syntax | `{group.token}`, curly braces, dot-separated, resolves to the target's `$value` | Same (`resolve.js`'s `ALIAS_RE`) | ✅ exact |
| border composite | `{color, width, style}` | Same required fields | ✅ core fields match |
| shadow composite | `{color, offsetX, offsetY, blur, spread, inset?}` | `{color, offsetX, offsetY, blur, spread}` (required fields) | ✅ required fields match |
| Component count per color space | every listed color space (sRGB, HSL, Lab, OKLCH, Display P3, etc.) has exactly 3 components | `components.length !== 3` check | ✅ correct for every space the spec defines |

**This resolves Phase 0's one flagged uncertainty definitively**: the structured color
object was the right call, not a guess that happened to work.

### One real bug found and fixed (not just documented)

The spec (color-type.md, "The `none` keyword"): *"The `none` keyword MAY be used in the
`components` array to indicate that a component is not applicable or not specified."*
`token-engine`'s color `check()` previously required every component to be a `number`,
which would **reject** a spec-valid color value using `none` (e.g. HSL white,
`components: ["none", 0, 100]`, the spec's own example). Fixed in `schema.js`: a component
may now be the literal string `"none"` or a number in range. New test in
`tests/tokens.test.mjs` proves both the fix (a `none`-bearing color validates cleanly) and
that genuine garbage (neither a number nor `"none"`) is still rejected. **97/97**
`token-engine` tests pass after the fix (96 original + 1 new).

### Real gaps found, documented, deliberately NOT fixed (scope discipline, not oversight)

| Gap | What the spec requires | What token-engine does |
| --- | --- | --- |
| `cubicBezier`, `duration` types | Both are defined, simple types (array of 4 numbers; `{value, unit: "ms"\|"s"}`) | Not modeled at all |
| `gradient`, `transition` composite types | Defined, with exact sub-field shapes | Not modeled at all |
| `strokeStyle` type | A string keyword (one of 8) OR an object `{dashArray, lineCap}` | Not modeled as its own type — `border.style` only checks `'style' in value`, not the actual keyword/object shape |
| `$ref` (JSON Pointer aliasing) | **"Tools MUST support JSON Pointer syntax"** — a real, explicit MUST requirement | Not supported at all — only curly-brace `{path}` aliasing exists |
| `$extends` (group inheritance) | Groups may inherit tokens/properties from another group, JSON-Schema-`$ref`-equivalent semantics | Not modeled |
| `$root` (reserved token name for a group's own base value) | A group may have a `$root` token alongside its children | Not modeled |
| `$deprecated` | Tokens and groups may be marked deprecated (`true`/`false`/explanation string) | Not modeled |
| `$schema` | Spec's own examples all include `"$schema": "https://www.designtokens.org/schemas/2025.10/format.json"` at the document root | Not emitted by `dtcgExport.js`'s `toDTCG` |
| Per-color-space component ranges | Each color space has its own valid range (e.g. HSL hue `[0,360)`, lightness `[0,100]`; sRGB `[0,1]`) | A single blanket `[0,1]` check applied regardless of `colorSpace` — correct for sRGB (what this app actually generates), silently wrong for any other space |
| Typography `letterSpacing` | Listed as one of 5 properties the typography `$value` object MUST have, with no "(optional)" marking (unlike shadow's explicitly-marked-optional `inset`) | Treated as optional (`required` list in `TOKEN_TYPES.typography.check` omits it) — a plausible but not 100% certain reading; flagged, not silently resolved either way |

**Why these are documented rather than fixed in Phase 1A:** every one of them is a real,
separable chunk of work (a new type's full validation + serialization + a renderer-visible
reason to exist, or a second alias-resolution mechanism parallel to the existing one).
Building any of them without an actual consumer needing them would be exactly the
"unnecessary dependencies and premature feature development" `AGENTS.md` warns against —
none of Phase 0/1A's fixture data uses `cubicBezier`, `gradient`, `transition`, `$ref`,
`$extends`, `$root`, or `$deprecated`, and the per-space range gap doesn't affect this
app's own sRGB-only generated systems. They're named here, specifically and individually
(not as a vague "more work needed" note), so whoever picks up Phase 1B/1C has a concrete,
scoped list rather than having to re-derive it.

### External tool compatibility — still explicitly unverified, not blocking

Per 1A's own instruction ("report actual external import compatibility separately. Do not
block on unavailable Figma/Tokens Studio access"): this environment has no access to
Figma's variable import, Tokens Studio, or Style Dictionary to actually test a round trip.
Spec-conformance (above) is now verified structurally — a meaningfully stronger claim than
Phase 0's "unverified" — but **compatibility with any specific external tool remains
untested and is not claimed**. That gap is unchanged from Phase 0 and is not a Phase 1A
regression; it's a standing limitation of this environment, named here so it isn't
conflated with the spec-conformance work that WAS done.

## Root regression command (1A's own acceptance gate: "no duplicated source, typed dependency tests")

A single command, run from the repo root, exercises every package in the workspace:

```sh
npm install   # first time only, or after adding a package
npm test      # runs every workspace package's own `test` script
```

`npm test`'s root script is `npm test --workspaces --if-present` (`package.json`) —
`--if-present` so a future package without its own `test` script doesn't fail the whole
run; every package added so far does have one. The command's own exit code is 0 only if
every workspace's own `node --test` run exits 0 — a single failing test anywhere fails the
root command, which is what makes this usable as a real regression gate, not just a runner.

**Full, final count, this command's actual output, run last in Phase 1A (after every other
1A task above):**

| Package | Tests | Phase 0 baseline | Phase 1A additions |
| --- | --- | --- | --- |
| `token-engine` | 97 | 96 | +1 (D15: DTCG `none`-keyword fix) |
| `brand-model` | 22 | 18 | +4 (D13: `applicationSystems.test.mjs`) |
| `campaign-fixture` | 7 | 6 | +1 (D13: real-fixture non-leak proof) |
| `renderers` | 5 | — (new package, D11) | +5 (extracted from `campaign-fixture`, which had no dedicated renderer tests of its own before — these 5 are net-new coverage, not a duplicate count) |
| `change-impact` | 9 | 5 | +4 (D12: asset/rule/messaging/missing-reference) |
| `portability` | 5 | 5 | 0 (unchanged — still passes against the extended fixture) |
| `persistence` | 12 | — (new package, D14) | +12 |
| **Total** | **157** | **130** | **+27** |

No Phase 0 test was deleted, skipped, or weakened to make Phase 1A's refactors pass — every
original assertion still runs (via updated, but behavior-identical, import paths after the
workspace consolidation, D10/D11). **This satisfies 1A's own acceptance bullet verbatim:
"Root regression command must include original 130 tests or documented equivalent coverage
plus new tests. Reference suite is separate and documented, not falsely counted as product
tests."** (The `experiments/design-studio-brand-foundation-module/` snapshot's own
reference-platform test suite, from Phase 0 Step E, is explicitly excluded from this
count — it is not part of the npm workspace and was never claimed as this repo's own
product tests; see `docs/HANDOFF.md`.)
