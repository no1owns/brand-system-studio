import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildNordlightBrand, buildLaunchCampaign } from '@brand-system-studio/campaign-fixture';
import { renderDeliverable } from '@brand-system-studio/renderers';
import { resolveToken, colorToCss } from '@brand-system-studio/token-engine';
import { createId, validateDeliverableRevision, validateIntentionalOverride } from '@brand-system-studio/brand-model';
import {
  computeAffected, findImpactedDeliverables, proposeRevisionsForChange, findUnresolvableDependencies,
  buildAliasGraph, transitivelyAffected,
} from '../src/index.js';

function freshFixture() {
  const brandResult = buildNordlightBrand();
  const campaignResult = buildLaunchCampaign(brandResult);
  const revisionsById = new Map(campaignResult.revisions.map(r => [r.id, r]));
  const overridesByRevisionId = new Map();
  for (const o of campaignResult.overrides) {
    if (!overridesByRevisionId.has(o.deliverableRevisionId)) overridesByRevisionId.set(o.deliverableRevisionId, []);
    overridesByRevisionId.get(o.deliverableRevisionId).push(o);
  }
  return { brandResult, campaignResult, revisionsById, overridesByRevisionId };
}

function changeToken(system, path, newHex) {
  // A deep-enough clone for this test's purposes: structuredClone the whole
  // system, then edit the one token in place on the clone (never the
  // original — tests must never mutate a fixture another test will reuse).
  const next = JSON.parse(JSON.stringify(system));
  const parts = path.replace('primitive.', '').split('.');
  let node = next.primitive;
  for (const part of parts.slice(0, -1)) node = node[part];
  node[parts.at(-1)].$value = { colorSpace: 'srgb', components: [0, 0, 0], alpha: 1, hex: newHex };
  return next;
}

test('transitivelyAffected walks the real alias chain, not just the one path that changed', () => {
  const { brandResult } = freshFixture();
  const graph = buildAliasGraph(brandResult.tokens, 'light');
  const affected = transitivelyAffected(graph, 'primitive.color.neutral.0');
  assert.ok(affected.has('primitive.color.neutral.0'));
  assert.ok(affected.has('semantic.color.surface.default'), 'surface.default aliases to neutral.0 in the light theme');
  assert.ok(!affected.has('semantic.color.action.primary'), 'action.primary aliases brand.600, not neutral.0 — must not be falsely flagged');
});

test('changing a primitive flags exactly the deliverables that declare that dependency, and no others', () => {
  const { brandResult, campaignResult } = freshFixture();
  const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedTokenPaths: ['primitive.color.neutral.0'] });
  const impacted = findImpactedDeliverables(campaignResult.deliverables, affected);
  const impactedChannels = new Set(impacted.map(i => i.deliverable.channel));

  assert.ok(impactedChannels.has('landing-page'));
  assert.ok(impactedChannels.has('social'));
  assert.ok(impactedChannels.has('email'));
  assert.ok(!impactedChannels.has('display-ad'), 'display-ad overrides surface.default and never declared it as a dependency, so it must not be flagged');
});

test('proposing revisions for an impacted token change creates new proposed revisions, leaves approved originals byte-for-byte untouched, and raises no review flags', () => {
  const { brandResult, campaignResult, revisionsById, overridesByRevisionId } = freshFixture();
  const frozenOriginals = new Map([...revisionsById].map(([id, r]) => [id, JSON.parse(JSON.stringify(r))]));

  const newTokens = changeToken(brandResult.tokens, 'primitive.color.neutral.0', '#eeeeee');
  const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedTokenPaths: ['primitive.color.neutral.0'] });

  const { proposals, reviewFlags } = proposeRevisionsForChange({
    deliverables: campaignResult.deliverables, revisionsById, overridesByRevisionId, affected,
    system: newTokens, theme: 'light', identity: brandResult.identity, logoRef: brandResult.logo.fileRef, render: renderDeliverable,
  });

  assert.equal(proposals.length, 3, 'landing-page, social, and email — not display-ad');
  assert.equal(reviewFlags.length, 0, 'a pure token change never raises a review flag');
  for (const { deliverable, previousRevision, proposedRevision } of proposals) {
    assert.deepEqual(revisionsById.get(previousRevision.id), frozenOriginals.get(previousRevision.id), 'the approved original must be exactly as it was, after proposing a successor');
    assert.equal(proposedRevision.status, 'proposed');
    assert.equal(proposedRevision.supersedes, previousRevision.id);
    assert.notEqual(proposedRevision.id, previousRevision.id);
    assert.deepEqual(validateDeliverableRevision(proposedRevision).errors, []);
    assert.notEqual(proposedRevision.content.html ?? proposedRevision.content.svg, previousRevision.content.html ?? previousRevision.content.svg, `${deliverable.channel}'s proposed content must actually differ from the approved original`);
  }
});

test('an impacted deliverable with an intentional override keeps that override’s value in its proposed revision, even though the underlying token changed', () => {
  const { brandResult, campaignResult, revisionsById, overridesByRevisionId } = freshFixture();

  // This time change the token the display ad's action button DOES track
  // live (action.primary), so the ad IS impacted — but its separately
  // recorded surface/text overrides must still hold in the new revision.
  const newTokens = changeToken(brandResult.tokens, 'primitive.color.brand.600', '#222299');
  const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedTokenPaths: ['primitive.color.brand.600'] });
  const impacted = findImpactedDeliverables(campaignResult.deliverables, affected);
  assert.equal(impacted.length, 4, 'all four deliverables declare a dependency on action.primary');

  const { proposals } = proposeRevisionsForChange({
    deliverables: campaignResult.deliverables, revisionsById, overridesByRevisionId, affected,
    system: newTokens, theme: 'light', identity: brandResult.identity, logoRef: brandResult.logo.fileRef, render: renderDeliverable,
  });

  const displayAdProposal = proposals.find(p => p.deliverable.channel === 'display-ad');
  assert.ok(displayAdProposal, 'the display ad must be among the proposals this time');
  const html = displayAdProposal.proposedRevision.content.html;

  const newAction = colorToCss(resolveToken('semantic.color.action.primary', newTokens, 'light').value);
  assert.ok(html.includes(newAction), 'the button must pick up the NEW action color');
  assert.ok(html.includes('#0a0a0a'), 'the override’s near-black background must still be present');
  assert.ok(html.includes('#f5f5f5'), 'the override’s light text color must still be present');

  assert.equal(displayAdProposal.carriedOverrides.length, 2, 'both overrides are carried forward onto the new revision');
  for (const o of displayAdProposal.carriedOverrides) {
    assert.deepEqual(validateIntentionalOverride(o).errors, []);
    assert.equal(o.deliverableRevisionId, displayAdProposal.proposedRevision.id, 'a carried-forward override belongs to the NEW revision, not the old one');
  }
  assert.notEqual(displayAdProposal.carriedOverrides[0].id, campaignResult.overrides[0].id, 'carrying an override forward creates a new record, never mutates the old one');
});

test('an unrelated token change (a different typography scale) impacts only the one deliverable that actually declares it', () => {
  const { brandResult, campaignResult } = freshFixture();
  const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedTokenPaths: ['semantic.typography.heading.1'] });
  const impacted = findImpactedDeliverables(campaignResult.deliverables, affected);
  assert.deepEqual(impacted.map(i => i.deliverable.channel), ['landing-page'], 'only the landing page declares a dependency on heading.1');
});

test('logo replacement (asset-type change) impacts only the deliverable that embeds it, and the proposal picks up the new file', () => {
  const { brandResult, campaignResult, revisionsById, overridesByRevisionId } = freshFixture();
  const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedAssetIds: [brandResult.logo.id] });
  const impacted = findImpactedDeliverables(campaignResult.deliverables, affected);
  assert.deepEqual(impacted.map(i => i.deliverable.channel), ['landing-page'], 'only the landing page embeds the logo asset');

  const NEW_LOGO_REF = 'packages/campaign-fixture/assets/nordlight-mark-v2.svg';
  const { proposals, reviewFlags } = proposeRevisionsForChange({
    deliverables: campaignResult.deliverables, revisionsById, overridesByRevisionId, affected,
    system: brandResult.tokens, theme: 'light', identity: brandResult.identity, logoRef: NEW_LOGO_REF, render: renderDeliverable,
  });

  assert.equal(reviewFlags.length, 0, 'an asset replacement is mechanically resolvable — it does not need human review the way a rule change does');
  assert.equal(proposals.length, 1);
  assert.ok(proposals[0].proposedRevision.content.html.includes(NEW_LOGO_REF), 'the proposed landing page must reference the NEW logo file');
  assert.ok(!proposals[0].proposedRevision.content.html.includes(brandResult.logo.fileRef), 'the proposed landing page must not still reference the OLD logo file');
});

test('a rule revision flags the deliverable that depends on it for REVIEW, without auto-regenerating its content', () => {
  const { brandResult, campaignResult, revisionsById, overridesByRevisionId } = freshFixture();
  const logoSafeAreaRule = brandResult.rules[0];

  const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedRuleIds: [logoSafeAreaRule.id] });
  const impacted = findImpactedDeliverables(campaignResult.deliverables, affected);
  assert.deepEqual(impacted.map(i => i.deliverable.channel), ['landing-page'], 'only the landing page declares a dependency on the logo safe-area rule');

  const { proposals, reviewFlags } = proposeRevisionsForChange({
    deliverables: campaignResult.deliverables, revisionsById, overridesByRevisionId, affected,
    system: brandResult.tokens, theme: 'light', identity: brandResult.identity, logoRef: brandResult.logo.fileRef, render: renderDeliverable,
  });

  assert.equal(proposals.length, 0, 'a rule-only hit must NOT produce an auto-generated content proposal');
  assert.equal(reviewFlags.length, 1);
  assert.equal(reviewFlags[0].deliverable.channel, 'landing-page');
  assert.equal(reviewFlags[0].ruleHits.length, 1);
  assert.equal(reviewFlags[0].ruleHits[0].id, logoSafeAreaRule.id);

  // The approved revision itself must be completely untouched — a review
  // flag is advisory, never a silent edit.
  const originalRevision = revisionsById.get(campaignResult.deliverables.find(d => d.channel === 'landing-page').currentRevisionId);
  assert.deepEqual(reviewFlags[0].revision, originalRevision);
});

test('a messaging update (new tagline) impacts every deliverable that renders it, and the proposal contains the new text', () => {
  const { brandResult, campaignResult, revisionsById, overridesByRevisionId } = freshFixture();
  const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedMessagingFields: ['tagline'] });
  const impacted = findImpactedDeliverables(campaignResult.deliverables, affected);
  assert.deepEqual(
    new Set(impacted.map(i => i.deliverable.channel)),
    new Set(['landing-page', 'social', 'display-ad', 'email']),
    'every deliverable declares a dependency on the tagline',
  );

  const newIdentity = { ...brandResult.identity, tagline: 'Boring infrastructure, on purpose. Now with fewer surprises.' };
  const { proposals, reviewFlags } = proposeRevisionsForChange({
    deliverables: campaignResult.deliverables, revisionsById, overridesByRevisionId, affected,
    system: brandResult.tokens, theme: 'light', identity: newIdentity, logoRef: brandResult.logo.fileRef, render: renderDeliverable,
  });

  assert.equal(reviewFlags.length, 0, 'a messaging update is mechanically resolvable, same as a token or asset change');
  assert.equal(proposals.length, 4);
  for (const p of proposals) {
    const content = p.proposedRevision.content.html ?? p.proposedRevision.content.svg;
    assert.ok(content.includes(newIdentity.tagline), `${p.deliverable.channel}'s proposed content must contain the NEW tagline`);
    assert.ok(!content.includes(brandResult.identity.tagline), `${p.deliverable.channel}'s proposed content must not still contain the OLD tagline`);
  }
});

test('findUnresolvableDependencies reports a dependency pointing at an asset/rule id that no longer exists, without throwing', () => {
  const { brandResult } = freshFixture();
  const assetsById = new Map([[brandResult.logo.id, brandResult.logo]]);
  const rulesById = new Map(brandResult.rules.map(r => [r.id, r]));

  const deliverableWithAMissingAsset = {
    dependsOn: [
      { type: 'asset', id: brandResult.logo.id },
      { type: 'asset', id: createId('asset') }, // a plausible-looking id that was never actually created — simulates an archived/deleted asset
      { type: 'rule', id: brandResult.rules[0].id },
    ],
  };

  const unresolvable = findUnresolvableDependencies(deliverableWithAMissingAsset, { assetsById, rulesById });
  assert.equal(unresolvable.length, 1);
  assert.equal(unresolvable[0].type, 'asset');
  assert.notEqual(unresolvable[0].id, brandResult.logo.id, 'the real, existing asset id must not be flagged');

  // A deliverable with every reference intact reports nothing.
  const clean = { dependsOn: [{ type: 'asset', id: brandResult.logo.id }, { type: 'rule', id: brandResult.rules[0].id }] };
  assert.deepEqual(findUnresolvableDependencies(clean, { assetsById, rulesById }), []);
});
