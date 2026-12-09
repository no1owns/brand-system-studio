# Architecture decision record: provisional hybrid

## Goal
A brand operations workspace spanning identity, strategy, voice, assets, channel systems, projects, creative deliverables, versions, approvals and agent interoperability. Support web, email, social, paid, presentation, motion, sales, print, events, internal and partner channels as registered deliverables; editable production support grows by module.

## Evidence
- Existing [ForgeHQ Brand System Studio](https://github.com/no1owns/ForgeHQ/tree/main/projects/brand-system-studio/source) is React/Vite, with primitive/semantic/component tokens, local state, exports and documented 96 tests. DTCG interoperability not verified externally.
- [Design Studio](https://github.com/itspatmorgan/design-studio) has React/TS/Vite, file-backed systems, documents, artifacts, module declarations, public #studio APIs and checks. It is early beta, local-first and static-view publishing, not hosted multi-user authoring. Upgrades are manual; default asset limit setting 750 KB.
- No runtime test has been executed in this audit.

## Decisions
Retain token resolution, validation, migration, guided edits, exports and tests from ForgeHQ. Evaluate Design Studio as replaceable shell, pin release with upstream history and notices. Add brand core and production modules without private platform imports. Remove heuristic character score from primary experience. Do not couple canonical schema to UI. Avoid backend and paid infrastructure until workflow proof. Public repo uses fictional assets.

## Domain contracts
Brand -> application system -> project -> deliverable -> revision. Each entity has stable ID and schema version. Brand contains identity, strategy, voice, rule and asset references. System inherits a brand revision and adds medium-specific rules. Project holds brief, audience, concepts, selected systems. Deliverable references system, inputs, composition, channel requirements. Revision pins exact input versions, status, artifacts, validation and explicit overrides. Approved revisions immutable; updates generate proposed revisions. Track asset licensing, source, usage and expiry. Dependency graph resolves token aliases, rule IDs, asset IDs and template versions; distinguish affected from unchanged/archived/overridden outputs.

## Portability
DTCG-shaped JSON after spec verification; JSON Schema, Markdown, SVG, CSS and manifest-based asset references. Composition JSON is distinct from preview renderer. Files and CLI first; Figma/Adobe/Google adapters and MCP later after round-trip tests. Git for text metadata and history; large binary assets external later. No automatic external sync until authorization and conflict policy.

## Boundaries
Canonical domain package and tests; token package; adapter layer; workspace modules; rendering/export adapters. Exact directory paths subject to upstream boundary checks. Local preview and static viewer are not hosted authentication. Print requires bleed, dimensions, color and preflight; motion requires timing/render/audio checks; slides require editable export; email requires compatibility validation. Declare capabilities independently.

## Roadmap
0 feasibility; 1 brand foundation and asset library; 2 campaign workflow; 3 production modules; 4 hosted collaboration and integrations. No deployment or merge without approval. If extension requires broad upstream changes or fails validation, adopt purpose-built shell while keeping canonical core.