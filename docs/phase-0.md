# Phase 0: feasibility gate

## Sequence
1. Clone pinned upstream release (README recommends v0.6.1; verify tag and commit before adoption). Preserve Git ancestry and MIT notices. Keep this documentation branch independent; migrate its docs deliberately. Do not force-push or merge unrelated histories without owner approval.
2. Run upstream setup, sync, tests, build and module boundary checks. Record environment and actual output.
3. Extract ForgeHQ token engine, exports, state-independent logic and relevant tests. Preserve attribution and behavior. Verify DTCG spec, aliases, theme and import round trips.
4. Build team module using supported #studio APIs only; confirm module disable/re-enable preserves data. Keep shell replaceable.
5. Create fictional brand, two application systems and one campaign with social, display, email and landing-page deliverables. Record dependencies and explicit override.
6. Change approved brand token or asset; show impacted outputs, propose revisions, keep approved originals and intentional overrides intact.
7. Export one portable agent context bundle and at least one actual channel artifact; explicitly label preview-only outputs.
8. Compare effort, extension fit and maintenance against standalone shell. Document go/no-go.

## Acceptance
- Clean pinned upstream build/test baseline, documented commands and results.
- Existing token tests pass after extraction; new schema and dependency tests pass.
- All four campaign outputs use shared brand references, not copied values.
- Change impact identifies affected outputs accurately, preserves approvals and overrides.
- Module boundaries pass; no broad core patches needed.
- Portable bundle can be read without workspace; no private data in public repo.
- No production deployment or changes to ForgeHQ.

## Stop conditions
Ask owner before upstream history migration requiring destructive Git operations, new paid service, real client assets, public deployment, merge to main, license decision or material scope change. If local execution unavailable, report it and hand off exact commands; do not mark tests passed.

## Status
Runtime feasibility demonstrated. All eight sequence steps implemented and tested on
branch `phase-0/feasibility-poc` (not merged to `main`, per the stop conditions above):
`packages/token-engine`, `packages/brand-model`, `packages/campaign-fixture`,
`packages/change-impact`, `packages/portability`, plus the Brand Foundation module
snapshot in `experiments/design-studio-brand-foundation-module/`. 130 tests passing
across these packages (96 + 18 + 6 + 5 + 5); see `docs/VALIDATION.md` for full,
real command output per step, `docs/DECISIONS.md` for implementation decisions and
their rationale, and `docs/HANDOFF.md` for findings, the acceptance-checklist
self-check, and the Option A/B/C recommendation. No deployment, no merge to `main`,
no changes to ForgeHQ — all guardrails held throughout.