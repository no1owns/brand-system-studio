# Notice

This package's `src/` and `tests/` are extracted, with light adaptation, from the MIT-licensed `no1owns/ForgeHQ` repository, `projects/brand-system-studio/source/src/{tokens,export,state}` and `tests/`, as it stood on `origin/main` at the time of extraction (Phase 0, Step C — see this repo's `docs/WORKLOG.md`).

Copyright for the originating code: No1 (ForgeHQ), MIT License. This package is likewise MIT licensed; see this repository's `LICENSE`.

## What changed in extraction

- `src/state/historyReducer.js` is a new file, not a verbatim copy: it keeps the framework-free parts of ForgeHQ's `src/state/store.js` (the `reducer` function and its helpers, i.e. the undo/redo history machine), and drops the two parts that are not framework-free — the `useProjectStore` React hook and its `localStorage` persistence — which stay out of scope for a canonical, UI-independent engine (see `docs/DECISIONS.md` D5). `validateProject` replaces the removed hook's inline `useMemo` validation call with a plain function of the same shape.
- `tests/store.test.mjs` is otherwise unchanged except its one import path, updated to point at `historyReducer.js`.
- Everything under `src/tokens/` and `src/export/` is copied verbatim (no logic changes); only this package's own `package.json`/`NOTICE.md`/`README.md` wrapper is new.

## What was not carried over

`src/components/` (the React UI: `TokenStyleSheet.jsx`, `ExportDialog.jsx`) and the `useProjectStore` hook were intentionally left in ForgeHQ / left out of this package, since they are UI, not canonical engine logic. This matches the repo's own guardrail: "keep canonical brand data independent of UI."
