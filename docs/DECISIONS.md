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
