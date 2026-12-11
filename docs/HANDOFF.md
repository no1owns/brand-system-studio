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

**Portability (Step H).** Packaging the Step F/G data into a self-describing, four-kind-labeled context package (editable source / rendered / preview / instructions, with `productionReady: false` stated explicitly) was straightforward, and produced one genuinely portable channel export — the landing page, with its logo inlined as a base64 `data:` URI, verified by actually opening it standalone in a browser (screenshot sent to the user), not just by inspecting markup. **The same shell-independence signal as Step G, repeated:** this package depends only on `token-engine`, `brand-model`, and `campaign-fixture` — zero dependency on Design Studio or any workspace UI. Known gaps: only one of four channels got a fully self-contained export file (the other three are editable-source records, not separately re-exported — D9); the vendored ZIP writer is text-only, so the preview screenshot ships alongside the archive, not inside it.

## Self-check against `docs/phase-0.md`'s own acceptance checklist

| Acceptance bullet | Status |
| --- | --- |
| Clean pinned upstream build/test baseline, documented commands and results. | Met — Step B, 413/413. |
| Existing token tests pass after extraction; new schema and dependency tests pass. | Met — Step C 96/96, Step D 18/18, Step G 5/5, Step H 5/5. |
| All four campaign outputs use shared brand references, not copied values. | Met — Step F's tests prove this by mutating a token and re-rendering; Step G/H's tests repeat the same proof independently. |
| Change impact identifies affected outputs accurately, preserves approvals and overrides. | Met — Step G, both the inclusion and exclusion cases tested. |
| Module boundaries pass; no broad core patches needed. | Met, with one caveat — Step E needed zero platform-core edits, but did surface one upstream test (`reference-links.test.js`) that breaks on any team module; worked around, not patched (D7). |
| Portable bundle can be read without workspace; no private data in public repo. | Met — Step H; the bundle is pure JSON/HTML/CSS text plus one fictional SVG, readable with no code from this repo. Fictional-brand-only confirmed throughout (no real client data anywhere in the repo). |
| No production deployment or changes to ForgeHQ. | Met — nothing deployed; ForgeHQ was never touched, only read from `origin/main` for extraction. |

**One deviation from `docs/phase-0.md`'s own Sequence item 5**, noted here rather than silently absorbed: it calls for "two application systems"; Step F built one (`paidSocialSystem`, with a recorded rule exception). The `ApplicationSystem` entity and the rule-exception mechanism are both exercised and tested either way — a second application system would exercise the same mechanism again, not a new one — but this is flagged explicitly rather than quietly treated as equivalent to what was asked for.

## Option A/B/C recommendation

**Primary recommendation: Option B — retain the extracted components (token engine, canonical brand/campaign model, change-impact, portability) and treat the workspace shell as a separate, lower-stakes decision, not a dependency the rest of the system is built on.**

The strongest evidence Phase 0 produced is about *where the dependency on Design Studio actually sits*. Of the five implementation packages built:

- `token-engine`, `brand-model`, `campaign-fixture`, `change-impact`, and `portability` — **all five** — are plain Node packages with **zero dependency on Design Studio**. They were built, tested (96 + 18 + 6 + 5 + 5 = 130 passing tests), and demonstrated entirely headlessly, via `node --test`, with no workspace shell running at all.
- **Only Step E** (one workspace UI module) touched Design Studio, and only to prove that a *view* onto the canonical model could be built inside it without core modification.

In other words: the hard, differentiating part of this platform — the canonical data model, the token engine, deterministic change-impact tracking, and portable export packaging — is already shell-agnostic. It does not require Design Studio, or any particular UI framework, to exist or to be correct. This directly answers the Phase 0 brief's own framing ("evaluate, not blindly adopt, Design Studio as a *replaceable* workspace shell") with a concrete result: it is, in practice, already decoupled, not just decouplable in theory.

**What Option A (continue extending Design Studio) would need to become fully viable**, based on concrete friction found, not speculation:
1. **Solve the vendoring gap (D6).** `brand-model` had to be copy-pasted into the Design Studio checkout for Step E, because the two are separate, unrelated Git repositories with no workspace link. A real adoption of Option A needs either a monorepo merge or `brand-model`/`token-engine` published as real installable packages — otherwise every module duplicates and drifts from the canonical source.
2. **Treat `reference-links.test.js` (D7) as a real, if minor, upstream maturity signal.** The module extension mechanism itself worked correctly and needed no core patch, but this is evidently the first team module most of the release suite's own tests have been run against. Low risk, but worth the owner's awareness before committing to this platform as the long-term shell.
3. Accept that Design Studio brings its own toolchain constraints (Node 24/pnpm 12 pin, its own Biome/Husky/Playwright setup, its own contributor/ownership-tier model) as a standing cost, not a one-time one.

**Option A is not disqualified** — Step E's result is a genuine, positive data point: the documented extension mechanism worked exactly as documented, data survived disable/re-enable, and no upstream code had to be changed. If the owner wants a ready-made, actively-maintained workspace UI and is willing to resolve the vendoring gap, Option A is a reasonable path, not a rejected one.

**Option C (adopt a different reference architecture) is not recommended on current evidence.** Nothing in Phase 0 surfaced a concrete deficiency in Design Studio that another platform would specifically solve — no stop condition was hit, no feature proved structurally unsupportable. Choosing Option C now would mean abandoning a working, tested integration (Step E) in favor of an unevaluated alternative, without a specific reason found in this feasibility check to do so. If a specific competing platform is a live candidate, it deserves its own Step-B-style baseline run before being weighed seriously — that work hasn't been done and shouldn't be assumed.

**Recommended next step, concretely:** proceed as if Option B is the default — keep building on the shell-agnostic packages (`token-engine`, `brand-model`, `change-impact`, `portability`) as the real product substance — while leaving the Step E Brand Foundation module in place as a working proof that Design Studio remains available as *one* possible front-end, not the only one, pending a decision on solving the vendoring gap (D6) if Option A is chosen later. This keeps the architecture-defining decision (which the brief itself flags as a stop condition — "a choice that would materially change product direction") genuinely open for the owner, rather than foreclosed by an implementation detail of how Phase 0 happened to be built.
