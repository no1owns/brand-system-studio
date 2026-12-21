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


## Owner quality benchmark — 2026-12-21
The owner supplied a high-fidelity multi-channel campaign concept board as the intended use case and visual quality benchmark. Keep the actual reference and any client materials private; do not commit the reference, client identifiers, logo, copy or assets to this public repository. Use an original fictional Nordlight campaign with equivalent complexity for tests.

The Studio must support art-directed creative production, not merely token recoloring or assembling generic template previews. A single brief should support coherent, differentiated creative directions, conceptual imagery, material/textural detail, believable mockups, intentional typography and layout, and channel-specific adaptation. A campaign board should communicate the concept, objective, audience, messaging variants, hero creative, supporting executions, placements and test hypotheses in one visual view. Keep the approved light hybrid interface; the work is the focal point.

### Generation and composition pipeline
1. Brief and context: select the campaign objective, audience, channels, approved message, visual territory, brand revision, assets and prohibited treatments. Retrieve relevant competitive references with source provenance when available; use them for differentiation rather than imitation.
2. Art direction: propose distinct concepts and visual treatments before rendering. Generate reference compositions and individual visual assets (e.g. editorial photography, textured illustration, conceptual imagery or product/report mockups), with controlled palette, composition, lighting, framing, and brand-specific motifs. Provide reference-image and edit/mask workflows when supported by the chosen tool.
3. Route by capability: use a verified image-generation/editing or mockup provider for high-fidelity imagery; vector/layout tools and deterministic renderers for precise typography, logos, CTAs, sizing and editable compositions. Do not require a model to render final copy, a precise mark or mandatory type layout into pixels. For a one-shot concept board, label baked-in text/graphics as a concept preview, not production source. Choose tools by demonstrated quality, editability, cost/access, privacy, output requirements and user preference, with relevant reference constraints. Keep the provider adapter independent of brand data, renderer and workspace.
4. Review and refine: compare concept directions, select a preferred treatment, pin/react to an image region or layer without typing, regenerate selected assets/regions or create a new revision when supported. Preserve approved elements, copy, intentional overrides and prior revisions; never update a brand rule from a reaction without explicit approval.
5. Campaign system: assemble approved image assets into editable compositions across channels. Adapt crop, hierarchy, copy length, aspect ratio, safe area, CTA and layout rather than simply stretching or clipping one master. Present a campaign board, contact sheet and placement previews from the same real deliverables. A/B variants should isolate the intended message or visual variable when practicable; distinguish plan from measured performance.
6. Handoff: register generated assets separately from editable deliverables with provenance (provider, model/version where available, prompt/recipe, source/rights, approved context revision, reference permissions, output dimensions, generation settings, source file/link and preview); never send confidential content automatically. Provide a manual export/download path when no provider is connected. Do not claim lossless editability for raster artwork.

### Quality gate: one complete fictional multi-channel campaign
- Campaign platform: objective, audience, direction, channel plan, concise messaging and at least two distinguishable concept/message treatments.
- High-quality art: a hero report/product mockup, an abstract/editorial conceptual image and a complementary human or object image, visually related yet not repeated everywhere; art direction shows deliberate lighting, realistic depth/material behavior where intended, texture, focal hierarchy, and clean accents. Assess subjective creative quality with human review, not a numeric AI originality or aesthetic score.
- Exact copy, logo and type: artwork may be raster, but final brand mark, headline, CTA and supporting text are separate editable elements in supported compositions; approved text is checked deterministically. No garbled lettering, visual artifacts, accidental logos, unintended clipping or illegible hierarchy in outputs.
- Adaptations: hero/landing page, paid/organic social, display and email; at least one channel-specific crop or composition and one-message-variable A/B proposal, readable at target size. Output labels and specs are truthful, especially email/client or paid-media validation.
- Traceability: choose a visual treatment, register art with versioned references, assemble and review four outputs, test a brand-rule or approved-asset change and show which deliverables need attention, preserve intentional exceptions, regenerate/selectively update without modifying approved originals.
- User can review the campaign as a coherent visual board rather than a collection of unrelated preview cards. Comparison, art selection, feedback and approval are familiar, lightweight interactions.

### Scope and delivery
Phase 1C/1D should build the campaign-board experience, asset registration, manual import/creation workflow, structured generation brief, capability-based recommendations and editable layout/review path using real fictional outputs. A quality demonstration can use separately generated or manually imported fictional assets; document whether generated inside Studio, external/manual, or locally rendered. This does not prove live provider execution. Treat live high-fidelity image generation as a prioritized next integration milestone requiring a real provider capability/rights/cost/privacy feasibility test and explicit authorization before external calls or spend. Do not claim the image benchmark is reached until a human evaluates a complete end-to-end campaign at intended output sizes. No new paid infrastructure, public release or use of real client materials authorized by this requirement.
