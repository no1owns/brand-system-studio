import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildNordlightBrand } from '../../campaign-fixture/src/brand.js';
import { buildLaunchCampaign } from '../../campaign-fixture/src/campaign.js';
import { renderDeliverable } from '../../campaign-fixture/src/renderAdapters.js';
import { resolveToken } from '../../token-engine/src/tokens/project.js';
import { colorToCss } from '../../token-engine/src/tokens/serialize.js';
import { validateDeliverableRevision, validateIntentionalOverride } from '../../brand-model/src/schema.js';
import { computeAffected, findImpactedDeliverables, proposeRevisionsForChange } from '../src/impact.js';
import { buildAliasGraph, transitivelyAffected } from '../src/aliasGraph.js';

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
  const { brandResult, campaignResult, revisionsById, overridesByRevisionId } = freshFixture();
  const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedTokenPaths: ['primitive.color.neutral.0'] });
  const impacted = findImpactedDeliverables(campaignResult.deliverables, affected);
  const impactedChannels = new Set(impacted.map(i => i.deliverable.channel));

  assert.ok(impactedChannels.has('landing-page'));
  assert.ok(impactedChannels.has('social'));
  assert.ok(impactedChannels.has('email'));
  assert.ok(!impactedChannels.has('display-ad'), 'display-ad overrides surface.default and never declared it as a dependency, so it must not be flagged');
});

test('proposing revisions for an impacted change creates new proposed revisions and leaves the approved originals byte-for-byte untouched', () => {
  const { brandResult, campaignResult, revisionsById, overridesByRevisionId } = freshFixture();
  const frozenOriginals = new Map([...revisionsById].map(([id, r]) => [id, JSON.parse(JSON.stringify(r))]));

  const newTokens = changeToken(brandResult.tokens, 'primitive.color.neutral.0', '#eeeeee');
  const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedTokenPaths: ['primitive.color.neutral.0'] });

  const proposals = proposeRevisionsForChange({
    deliverables: campaignResult.deliverables, revisionsById, overridesByRevisionId, affected,
    system: newTokens, theme: 'light', identity: brandResult.identity, logoRef: brandResult.logo.fileRef, render: renderDeliverable,
  });

  assert.equal(proposals.length, 3, 'landing-page, social, and email — not display-ad');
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

  const proposals = proposeRevisionsForChange({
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
  const { brandResult, campaignResult, revisionsById, overridesByRevisionId } = freshFixture();
  const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedTokenPaths: ['semantic.typography.heading.1'] });
  const impacted = findImpactedDeliverables(campaignResult.deliverables, affected);
  assert.deepEqual(impacted.map(i => i.deliverable.channel), ['landing-page'], 'only the landing page declares a dependency on heading.1');
});
