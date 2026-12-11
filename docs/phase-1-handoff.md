# Coding agent handoff — Phase 1

Owner selected Option B. Work on phase-1/workspace in no1owns/brand-system-studio. Read AGENTS.md and docs/phase-1.md plus Phase 0 evidence. Treat Phase 0 package code as the baseline; preserve tests. Do not adopt Design Studio as runtime dependency or delete its experimental snapshot.

Begin with 1A only. Inspect current package manifests/source/tests and branch history. Run baseline tests, report actual results, then consolidate local dependencies and implement typed change-impact coverage, a second system and persistence boundary per plan. Keep product packages independent from UI. Record decisions and tests as you go. Keep all data fictional; scan for secrets before commits. Push reversible commits to the development branch. Do not touch ForgeHQ, main, hosting or DNS.

After 1A, provide a handoff including commands/results, changed files, open issues and recommended UX design constraints. Proceed with 1B exploration/documentation only, not full UI implementation. Present wireframes and two visual directions for owner review. Stop at UX approval gate before 1C. No paid infrastructure, cloud auth, registry publishing or unverified compatibility claims.

Use docs/DECISIONS.md, WORKLOG.md, VALIDATION.md and HANDOFF.md as living records; distinguish Phase 0 evidence from Phase 1. Update status in docs/phase-1.md. If a test cannot run, report why. Preserve approved revisions and explicit overrides. Use deterministic references rather than AI guessing.
