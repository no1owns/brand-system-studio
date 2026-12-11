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

## Step E–H

Not yet run — pending.
