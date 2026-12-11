# Brand Foundation

Phase 0 feasibility module (`no1owns/brand-system-studio`, Step E) — proves the documented Design Studio module extension mechanism can read and write real, schema-validated canonical brand data, not that this is a finished editor.

## What it does

- `build.ts` loads `data/brand.json` on every manifest build, validates it against the vendored `brand-model` schema, and contributes `{ brand, version, validationErrors }` to the manifest.
- `app.tsx` reads that contribution with `contribution()`/`useManifest()` from `#studio/data` and renders the brand's identity. It does not keep its own duplicate copy of the brand state.
- `server.ts` exposes one local route, `approve`, which runs the brand-model's `approveBrandVersion` (never mutates its input — see `node/brand-model/lifecycle.js`) and persists the result back to `data/brand.json`.
- `node/brand-model/` is a vendored snapshot of `packages/brand-model/src/` from `no1owns/brand-system-studio`; see `node/brand-model/PROVENANCE.md` for why it's copied rather than installed as a dependency.

## Verified (Phase 0, Step E)

- `pnpm studio create-module brand-foundation --yes` scaffolded the module via the documented CLI (required `pnpm join --yes` first, to register a local contributor as personal-mode Admin).
- `pnpm check`, `pnpm typecheck`, and `pnpm build` all pass with this module enabled.
- Loaded `/brand-foundation` in a real browser (Playwright against the dev server): the page renders the canonical brand's name, tagline, voice, and messaging pillars, and the "Approve this version" button calls the server route and flips the on-disk `data/brand.json` from `draft` to `approved`.
- `pnpm studio disable brand-foundation --yes` turns the module off; `data/brand.json` and its approved status are untouched afterward, and `pnpm check` still passes with the module disabled. `pnpm studio enable brand-foundation --yes` restores the page, which still shows the approved data — confirmed live in the browser, not just by inspecting the file.

## One real finding

Declaring `sourceFiles()` in `build.ts` (to expose `data/brand.json` through the Documentation module's generic source editor) broke two of this repo's own tests — `src/platform/node/lib/source-permissions.test.js` and `src/platform/node/lib/reference-links.test.js` — because they hardcode exact, closed lists of files/glob patterns that assume no team module is installed. The `reference-links.test.js` failure in particular hardcodes `/platform/modules/${id}/*.md` for *every* enabled module, when a team-root module (`src/modules/<id>/`) correctly produces `/modules/${id}/*.md` instead; the test's expectation, not the production glob code, is what's wrong for a mixed supplied/team module set. This module now omits `sourceFiles()` to avoid the first issue; the second is a latent upstream test gap that only reproduces once any team module exists, and was left unfixed (not our test to edit, and not a bug in our module) — see `docs/VALIDATION.md` (Step E) and `docs/HANDOFF.md` in `no1owns/brand-system-studio` for the full account.
