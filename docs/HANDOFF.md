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

**Change-impact / brand change intelligence (Step G) — the central Phase 0 acceptance test, and it held up.**
- A deterministic alias-graph walk (build the forward alias map once, invert it, BFS from the
  changed token) correctly identifies every deliverable that transitively depends on a changed
  token — no AI inference anywhere in the mechanism, matching the brief's explicit requirement.
- The hardest part of this requirement — *not* blindly propagating a change onto a deliverable
  that has an intentional override on the affected field — worked cleanly because Step D's
  `IntentionalOverride` was modeled as a first-class entity from the start: the impact check
  simply asks "does this deliverable's approved revision already own this field via an
  override?" and skips it if so, while still correctly reaching that same deliverable when a
  *different*, non-overridden field changes.
- Proposals are generated as new `proposed` revisions via `brand-model`'s existing immutable
  `reviseDeliverableRevision` — Step D's lifecycle rules did the heavy lifting here too; Step G
  added no new mutation primitive, just a graph query that decides *which* deliverables to call
  it on.
- Verified non-destructively and non-silently: approved originals are asserted byte-for-byte
  unchanged after a proposal is generated, and overrides are asserted to carry forward with
  identical values rather than being dropped or auto-updated. `scripts/demo.mjs` prints a
  human-readable report explicitly labeled "awaiting review" — nothing auto-approves.
- **Real gap, not yet solved (see D8):** the dependency graph covers token aliases only. A
  deliverable's dependency on a `BrandRule` or an `Asset` (e.g. "uses this logo," "must satisfy
  this contrast rule") isn't tracked. This fixture's four deliverables only have token
  dependencies, so it doesn't block Step G's own test, but any real implementation needs the
  graph generalized to rule/asset dependencies, not just token aliases — this is likely the
  single most consequential scope item for whichever option is chosen, since "brand change
  intelligence" over a real brand system will mean far more rule/asset edges than token edges.

## Option A/B/C recommendation

Not yet written — pending Step H (portability export). Will be grounded in what that step shows about packaging a brand+campaign context and producing a real channel export, in addition to what Steps B–G already show.
