# Phase 1B — UX design review

## Decision gate 01: workspace experience
Owner selected hybrid in Round 1. This approves the workspace direction, not final UI or permission to begin 1C. Figma review: https://www.figma.com/design/f9wSty4tga9lJjgvUi5dOF?node-id=13-129
- A Editorial: 13:143
- B Spatial: 13:235
- C Adaptive: 13:315

Preserve the editorial quality of A, freeform visual exploration and pinned feedback of B, and task-specific views and revision comparison of C. Use a consistent shell across Intelligence, Brand, Create and Review. Gallery/canvas/compare/list are views of the same underlying objects rather than separate copies. Contextual inspector and tool actions respond to selection; canvas should dominate, with collapsible navigation and inspector. Avoid dashboard-first UX and unnecessary cards. Keyboard-accessible alternatives to spatial gestures are required.

## Round 2
Develop a connected design journey using fictional Nordlight content:
1. Intelligence: source-linked visual research board, category conventions and differentiation hypotheses. Manual reference collection first. Keep references distinct from approved assets.
2. Brand: editorial identity, visual token specimens, guidelines with inherited rules and justified exceptions.
3. Create: campaign gallery, spatial creative board and recommend-only workflow planning, with tool selection rationale and manual override.
4. Review: contextual annotations tied to revision and location, explicit correction vs suggestion, side-by-side comparisons, separate rule-review flags and deterministic proposed revisions, preserved intentional overrides.
5. Export: source/render/preview/instructions and honest readiness labels.

Provisional interaction defaults: non-destructive branching, contextual AI recommendations with human approval, persistent selected object when switching views, explicit brand version, no fake provider execution. Design feedback is not automatically a brand rule. No external source retrieval, paid tools, cloud or new engineering scope authorized by this decision.

## Remaining review gates
Visual language and interaction refinement; connected prototype and accessibility review; explicit owner approval of final UX before Phase 1C. Round 1 screens structurally confirmed in Figma; screenshots were unavailable, so visual QA remains open. Existing Phase 0/1A engineering stays unchanged. See competitive-intelligence.md and creative-orchestration.md for scope and constraints.


## Owner decision — 2026-12-17: light hybrid baseline
Owner confirmed the navigation, hierarchy and contextual controls feel natural, and requested less dependence on typing and adoption of established interaction patterns rather than reinventing them. The light hybrid is the approved product direction. Round 3 is a visually checked, editable screen set with verified Figma prototype connections; it is not a functional backend or a full accessibility test. Figma: https://www.figma.com/design/f9wSty4tga9lJjgvUi5dOF?node-id=68-176. Prepare Phase 1C against this direction. Preserve the four modes and keep artwork dominant; no permanent feedback sidebar.

### Adopt familiar interaction conventions (reference, not visual cloning)
- Figma — pin a location or select a region, inspect a thread only when opened, Escape exits feedback mode. Use keyboard-accessible equivalents. https://help.figma.com/hc/en-us/articles/360041068574-Add-comments-to-files
- Frame.io — review revisions side by side, keep quick reactions separate from approval, resolve addressed feedback, and keep revision history. https://help.frame.io/en/articles/9952618-comparison-viewer and https://help.frame.io/en/articles/9105278-comments-panel-overview
- Dropbox Replay — draw/circle/underline directly on an image or PDF; later support temporal annotations for motion. https://help.dropbox.com/view-edit/dropbox-replay-feedback
- Frontify — explicit approval request and decision for an asset, separate from informal feedback; visible approval history. https://help.frontify.com/en/articles/4111876-feedback-and-approval-process

### Phase 1C review acceptance criteria
1. A reviewer can inspect artwork with panels closed, select a point/region, and leave a useful structured response without writing a comment. Offer a small set of descriptive reactions (Works well, Needs refinement, Off-brand concern), optionally targeted by aspect (color, typography, composition, imagery, messaging); these are Studio-specific proposals, not claims that the reference tools all implement them.
2. Support familiar optional text, thread and resolution, visual choice between variations, and an explicit approve/request-changes action independent of reactions. A reviewer must be able to reject a proposed revision without being forced to compose prose; optional reason categories provide context. Feedback and approvals remain revision-specific, and coordinates use normalized artifact-local anchors or a stable element ID when available.
3. Distinguish preferences, suggestions, potential rule violations and mandatory approved rules. AI can summarize or propose changes using structured feedback; no auto-promotion into a brand rule, automatic approval, or overwrite of approved originals. Present a reviewable proposal, not silent regeneration.
4. Provide a non-spatial keyboard-accessible route to the same controls and ensure undo/cancel, focus management, readable labels and touch targets. Keep annotations visible on demand; do not cover artwork by default.
5. Later increments: freehand annotation, voice dictation/notes with explicit consent and preview before saving/sending, video time-range feedback, shared live review, and external integrations. Evaluate existing appropriately licensed accessible libraries before implementing generic interactions; no visual clone of proprietary interfaces, paid services or new provider commitment without review.
6. Validate with a complete local workflow: inspect deliverable, pin and react without typing, compare and choose a revision, approve or request changes explicitly, persist the feedback/decision on the correct revision, and preserve original plus channel overrides.

This is a UX and implementation scope decision only; the current Figma feedback panel remains a sample text-centered state that should be revised to a reaction-first, optional-comment interaction before implementation QA. No deployment or main-branch merge is authorized.
