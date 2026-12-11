# Creative orchestration — Phase 1 design addendum

Owner requested FLORA research during Phase 1 planning, 2026-12-10. Option B remains approved. This is a design requirement and future integration direction, not permission to purchase services or execute external tools.

## Reference research
- Ivy launch, Dec 10 2026: https://flora.ai/blog/introducing-ivy — FLORA describes a Mac assistant coordinating native creative applications and returning editable results, with review in one place.
- FAUNA: https://docs.flora.ai/editor/fauna — agent selects models and builds node-based workflows.
- Techniques: https://florafauna.io/blog/techniques — reusable workflows.
- MCP/API/CLI: https://flora.ai/blog/introducing-the-flora-mcp-api-cli — external agents and automation access creative capabilities.
- Brand OS: https://try.flora.ai/brand-os — source-linked structured brand rules, version-pinned task-specific context, guideline checking and portable exports.
These are vendor-described capabilities, not independently exercised integrations.

## Product requirements
Brand System Studio is the canonical brand and creative operations layer, not a universal native editor or a generative model provider. Use external creative tools when they best serve the task. FLORA may be an optional provider alongside others; no hard dependency.
- Capability registry: provider, action, supported input/output formats, editable output, modality, requirements, permissions, cost/latency where known, availability, verification status. Never infer an integration exists.
- Task contract: intent, channel, deliverable specs, brand revision, approved assets, relevant rules, creative direction, budget/privacy constraints, desired editability.
- Context compiler: return task-specific pinned rules/tokens/assets with source references and explicit exceptions, not an entire brand book by default.
- Planner/router: match required capabilities and format constraints first, rank feasible alternatives by user preferences, quality evidence, editability, cost and access. Explain selection and fallback. Allow manual override. No unsupported score claims.
- Workflow graph: typed nodes, explicit inputs/outputs/dependencies, reusable recipes, review checkpoints, execution status, provenance. Provide both simple guided view and optional advanced workflow view.
- Tool adapters: separate recommend-only, export/manual handoff, and executable verified integration modes. Local-first CLI/file exchange first; MCP/API connectors later after authorization. No automatic uploads, paid generations or external writes without appropriate approval.
- Output registration: preserve native editable source or link where supported, rendered preview, provider/model/version, asset references, generation parameters, approval status. Validate against applicable brand/channel rules and report fixes; no automatic approval or overwrite.
- Rule source and lifecycle: each rule may link to guideline page/source, examples, severity, scope and version. Distinguish deterministic checks from subjective creative feedback.

## Phase 1 scope
1A: assess typed rule/asset/message/template dependencies and task-context contract while consolidating core. A minimal local capability registry and deterministic recommend-only planner may be prototyped after core regression passes; no live provider integrations.
1B: include a creative task composer, proposed tool sequence, explanation/manual selection, reusable workflow recipes and review board in UX concepts. Owner review before UI build.
1C/1D: demonstrate one local or manual-handoff workflow using fictional brand and real registered outputs; label unconnected tools clearly. Do not add full node editor, native desktop automation, cloud auth or paid services to Phase 1 unless separately approved.

Example: create launch campaign from approved brief; resolve brand context; recommend existing asset retrieval or image generation, then Figma/SVG composition, email HTML and web renderer as appropriate; human reviews plan; local execution or manual handoff; register outputs and run brand checks; propose revisions when brand changes.

## Differentiation hypothesis
Combine brand source of truth, channel systems, creative production planning, portable editable handoffs and deterministic change intelligence. FLORA demonstrates market relevance but also overlaps substantially; validate competitive differentiation through real workflows, especially version-pinned dependency analysis and approved-revision preservation. No unsupported superiority claims.
