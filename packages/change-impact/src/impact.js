// Phase 0, Step G — the brief's "central Phase 0 acceptance test":
// deterministic dependency tracking (no AI inference) from a changed
// token/rule/asset/messaging field to the deliverables that depend on it,
// proposing new revisions while leaving approved originals and intentional
// overrides exactly as they were, for a human to inspect before accepting.
//
// Phase 1A generalized this beyond tokens: asset and rule hit-detection
// already worked structurally in Phase 0 (dep.type 'rule'/'asset' were
// checked) but had no fixture consumer or test exercising them; Phase 1A
// adds a real rule/asset consumer (campaign-fixture's landing-page now
// declares the logo-safe-area rule and the logo asset) and a new
// 'messaging' dependency type (identity fields — tagline, name,
// messagingPillars — are real render inputs, same as a token). See
// docs/DECISIONS.md D12.
import { reviseDeliverableRevision, createIntentionalOverride } from '@brand-system-studio/brand-model';
import { buildAliasGraph, transitivelyAffected } from './aliasGraph.js';

// Which of a deliverable's declared dependencies are hit by this change.
// A deliverable is impacted only by what it DECLARES it depends on
// (deliverable.dependsOn) — not by every token that happens to exist, and
// not by a token an override has already taken over (see campaign-fixture:
// the display ad doesn't declare surface.default as a dependency, because
// its own override is the authoritative source for that field).
function hitDependencies(deliverable, affected) {
  return deliverable.dependsOn.filter(dep => {
    if (dep.type === 'token') return affected.tokenPaths.has(dep.path);
    if (dep.type === 'rule') return affected.ruleIds.has(dep.id);
    if (dep.type === 'asset') return affected.assetIds.has(dep.id);
    if (dep.type === 'messaging') return affected.messagingFields.has(dep.field);
    return false;
  });
}

// A deliverable's declared rule/asset dependencies that don't resolve
// against the CURRENT entity set — e.g. an asset id that no longer exists
// (archived or deleted) or a rule id that's gone. Reported, never thrown:
// a missing reference is real information for a reviewer, not a crash.
// Token paths are not checked here — campaign-fixture's own tests already
// assert every declared token path resolves against the live system; this
// function covers the two reference types that point at separate entity
// records (assets, rules) rather than into the token system itself.
export function findUnresolvableDependencies(deliverable, { assetsById = new Map(), rulesById = new Map() } = {}) {
  return deliverable.dependsOn.filter(dep => {
    if (dep.type === 'asset') return !assetsById.has(dep.id);
    if (dep.type === 'rule') return !rulesById.has(dep.id);
    return false;
  });
}

// Computes everything affected by a change, in one deterministic pass: the
// changed token path plus its full alias-chain of dependents (see
// aliasGraph.js), and any directly-named changed rules/assets/messaging
// fields. No transitive chain exists for rule/asset/messaging — a
// deliverable either directly declares the reference or it doesn't; only
// tokens alias into other tokens.
export function computeAffected({
  system, theme, changedTokenPaths = [], changedRuleIds = [], changedAssetIds = [], changedMessagingFields = [],
}) {
  const graph = buildAliasGraph(system, theme);
  const tokenPaths = new Set();
  for (const path of changedTokenPaths) for (const p of transitivelyAffected(graph, path)) tokenPaths.add(p);
  return {
    tokenPaths,
    ruleIds: new Set(changedRuleIds),
    assetIds: new Set(changedAssetIds),
    messagingFields: new Set(changedMessagingFields),
  };
}

export function findImpactedDeliverables(deliverables, affected) {
  return deliverables
    .map(deliverable => ({ deliverable, hits: hitDependencies(deliverable, affected) }))
    .filter(({ hits }) => hits.length > 0);
}

// For each impacted deliverable, split its hits into two independent
// concerns:
//   - token/asset/messaging hits have a concrete new value to pull in
//     mechanically — re-render and propose a new revision, same as Phase 0.
//   - rule hits do NOT get an auto-generated proposal. A rule change (e.g.
//     "the mark's safe-area requirement was revised") is guidance a human
//     needs to evaluate against the actual layout, not a value a renderer
//     can mechanically resolve — "rule changes trigger review, not blind
//     layout edits" (docs/phase-1.md, 1A). A rule hit always produces a
//     reviewFlag, in addition to a content proposal if the deliverable also
//     has non-rule hits.
//
// For proposed content: first collect any overrides on the deliverable's
// current approved revision and pass their values straight through to the
// render call, so a field the deliverable deliberately doesn't track live
// (because an override already owns it) survives the regeneration
// untouched. The override records themselves are re-created (new ids)
// attached to the new revision — same content, carried forward
// deliberately, never silently dropped — consistent with how the rest of
// the lifecycle never mutates an existing entity in place.
//
// `identity` is the CURRENT (possibly changed) identity to render with,
// same role as `system` for tokens — if a messaging field changed, pass the
// updated identity object here.
export function proposeRevisionsForChange({
  deliverables, revisionsById, overridesByRevisionId, affected, system, theme, identity, logoRef, render,
}) {
  const impacted = findImpactedDeliverables(deliverables, affected);
  const proposals = [];
  const reviewFlags = [];

  for (const { deliverable, hits } of impacted) {
    const ruleHits = hits.filter(h => h.type === 'rule');
    const otherHits = hits.filter(h => h.type !== 'rule');
    const current = revisionsById.get(deliverable.currentRevisionId);

    if (ruleHits.length > 0) {
      reviewFlags.push({ deliverable, revision: current, ruleHits, reason: 'rule change requires human review, not an automatic re-render' });
    }

    if (otherHits.length === 0) continue;

    const existingOverrides = overridesByRevisionId.get(current.id) ?? [];
    const overrideValues = Object.fromEntries(existingOverrides.map(o => [o.target.path, o.overrideValue]));

    const newContent = render(deliverable.channel, system, theme, identity, { logoRef, overrides: overrideValues });
    const proposed = reviseDeliverableRevision(current, { content: newContent });
    const carriedOverrides = existingOverrides.map(o => createIntentionalOverride({
      deliverableRevisionId: proposed.id, target: o.target, overrideValue: o.overrideValue, reason: o.reason,
    }));
    const proposedWithOverrides = { ...proposed, overrideIds: carriedOverrides.map(o => o.id) };

    proposals.push({
      deliverable,
      previousRevision: current,
      proposedRevision: proposedWithOverrides,
      affectedDependencies: hits,
      carriedOverrides,
    });
  }

  return { proposals, reviewFlags };
}
