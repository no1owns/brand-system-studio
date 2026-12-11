# Handoff

Running findings log, kept current throughout Phase 0, not written only at the end. The final section — the Option A/B/C recommendation — is filled in once Steps F–H are done; everything above it is already final as of the step it names.

## Findings so far

**Toolchain.** Design Studio v0.6.1 needs Node ≥24 <25 and pnpm ≥12 <13; this is a real but minor friction (resolved — see `docs/WORKLOG.md`), not a blocker.

**Reference baseline (Step B).** Clean install, check, typecheck, test (413/413), build on an unmodified v0.6.1 checkout. The platform itself is in good shape.

**Token engine (Step C).** The existing ForgeHQ token engine extracts cleanly with zero logic changes (96/96 tests unchanged) once separated from its one React-coupled file (`state/store.js`, split at D5). DTCG output is structurally correct by direct inspection; genuinely unverified against real external DTCG consumers (Figma, Tokens Studio) — flagged honestly, not claimed.

**Canonical model (Step D).** A versioned, immutability-enforcing domain model (`packages/brand-model`) was straightforward to build independent of any UI; 18/18 tests including a byte-for-byte proof that approving, then revising, never mutates the approved original.

**Module extension mechanism (Step E) — the first real signal on Option A vs. B.**
- The documented mechanism (`pnpm studio create-module`, `module.ts`/`build.ts`/`server.ts`/`app.tsx`, `contribution()`/`callModule()`) works as documented: a module reading and writing real, externally-validated canonical data (not hand-rolled module-local state) was achievable without any platform-internal modification.
- Disable/enable genuinely preserves data, confirmed live in the browser, not just by inspecting files on disk.
- **Friction found:** this is evidently the first team module most of this reference platform's own release-suite tests have ever been exercised against. One test (`reference-links.test.js`) hardcodes an assumption that breaks the moment any team module exists, and needed to be worked around (by removing an unneeded `sourceFiles()` declaration) rather than fixed, since it's upstream-owned code. This suggests the "modular, team modules are first-class" story is correct in the production code paths but not yet fully proven out in the platform's own test coverage — worth weighing in the final recommendation as a maturity signal, not a functional blocker.
- **Real integration gap, not yet solved:** canonical model code had to be vendored (copy-pasted) into the Design Studio checkout rather than installed as a dependency, because the two are separate, unrelated repositories (D6). Whichever option is chosen, this needs an actual answer — either Design Studio and the canonical model live in one monorepo/workspace, or the model is published as an installable package.

**Fictional campaign (Step F).** Building a real multi-deliverable campaign on the canonical model + token engine was straightforward: four channel deliverables, each genuinely rendered from live token values (proven by mutating a token and re-rendering, not just asserted), with a deliberate, reasoned creative override recorded as a first-class entity rather than a silent hex edit. The one open gap: asset path resolution between "canonical repo-relative reference" and "a viewable rendered artifact" isn't solved yet — a real export adapter (Step H) needs to handle this properly, not via a one-off preview script hack.

## Option A/B/C recommendation

Not yet written — pending Steps G (change-impact demo) and H (portability export). Will be grounded in what those steps show about building real campaign/production workflow on top of this foundation, not just the module mechanism alone.
