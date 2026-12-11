# What this is

This is a snapshot of the `brand-foundation` module exactly as it was built and tested (Phase 0, Step E) in a local, shallow clone of `itspatmorgan/design-studio` at tag `v0.6.1`. It is kept here for review and reproducibility — it is **not** meant to run from inside this repo. `module.ts`/`app.tsx`/`build.ts`/`server.ts` import from `#studio/*`, which only resolves inside an actual Design Studio checkout (`package.json`'s `imports` field maps it to `src/platform/api/*.ts`), and `app.tsx` is JSX that needs Design Studio's own Vite/React/Tailwind setup.

`node/brand-model/` is a vendored copy of this repo's own `packages/brand-model/src/`, identical at the time of this snapshot — that duplication is the actual Step E finding (see `node/brand-model/PROVENANCE.md` and this repo's `docs/HANDOFF.md`): a real deployment needs the canonical model published/linked as an installable package, not copy-pasted across repository boundaries.

To reproduce: clone `itspatmorgan/design-studio` at `v0.6.1`, run `pnpm join --yes` then `pnpm studio create-module brand-foundation --yes`, then copy this snapshot's files over the scaffold's. See `docs/VALIDATION.md` (Step E) in this repo for the exact commands run and their results.
