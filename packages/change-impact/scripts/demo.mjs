// Runs the Step G scenario end to end and prints a human-readable impact
// report — this is "inspection before acceptance": proposals are printed,
// never auto-approved. A real workspace UI would show this as a review
// screen; nothing here accepts a proposal on the brand's behalf.
import { buildNordlightBrand } from '../../campaign-fixture/src/brand.js';
import { buildLaunchCampaign } from '../../campaign-fixture/src/campaign.js';
import { renderDeliverable } from '../../campaign-fixture/src/renderAdapters.js';
import { resolveToken } from '../../token-engine/src/tokens/project.js';
import { colorToCss } from '../../token-engine/src/tokens/serialize.js';
import { computeAffected, findImpactedDeliverables, proposeRevisionsForChange } from '../src/impact.js';

function changeToken(system, path, newHex) {
  const next = JSON.parse(JSON.stringify(system));
  const parts = path.replace('primitive.', '').split('.');
  let node = next.primitive;
  for (const part of parts.slice(0, -1)) node = node[part];
  node[parts.at(-1)].$value = { colorSpace: 'srgb', components: [0, 0, 0], alpha: 1, hex: newHex };
  return next;
}

const brandResult = buildNordlightBrand();
const campaignResult = buildLaunchCampaign(brandResult);
const revisionsById = new Map(campaignResult.revisions.map(r => [r.id, r]));
const overridesByRevisionId = new Map();
for (const o of campaignResult.overrides) {
  if (!overridesByRevisionId.has(o.deliverableRevisionId)) overridesByRevisionId.set(o.deliverableRevisionId, []);
  overridesByRevisionId.get(o.deliverableRevisionId).push(o);
}

const CHANGED_PATH = 'primitive.color.brand.600';
const OLD_HEX = colorToCss(resolveToken('semantic.color.action.primary', brandResult.tokens, 'light').value);
const NEW_HEX = '#222299';
const newTokens = changeToken(brandResult.tokens, CHANGED_PATH, NEW_HEX);

console.log(`Change: ${CHANGED_PATH} -> ${NEW_HEX} (this is the brand's primary action color, ${OLD_HEX} before the change)\n`);

const affected = computeAffected({ system: brandResult.tokens, theme: 'light', changedTokenPaths: [CHANGED_PATH] });
console.log('Tokens transitively affected:', [...affected.tokenPaths].join(', '), '\n');

const impacted = findImpactedDeliverables(campaignResult.deliverables, affected);
console.log(`Impacted deliverables (${impacted.length} of ${campaignResult.deliverables.length}):`);
for (const { deliverable, hits } of impacted) {
  console.log(`  - ${deliverable.channel} (${deliverable.name}) — via ${hits.map(h => h.path ?? h.id).join(', ')}`);
}
console.log();

const proposals = proposeRevisionsForChange({
  deliverables: campaignResult.deliverables, revisionsById, overridesByRevisionId, affected,
  system: newTokens, theme: 'light', identity: brandResult.identity, logoRef: brandResult.logo.fileRef, render: renderDeliverable,
});

console.log('Proposed revisions (awaiting review — nothing auto-approved):');
for (const p of proposals) {
  console.log(`  - ${p.deliverable.channel}: ${p.previousRevision.id} (approved) -> ${p.proposedRevision.id} (${p.proposedRevision.status})`);
  if (p.carriedOverrides.length) {
    console.log(`    carries forward ${p.carriedOverrides.length} intentional override(s), unchanged: ${p.carriedOverrides.map(o => `${o.target.path}=${o.overrideValue}`).join(', ')}`);
  }
  console.log(`    approved original ${p.previousRevision.id} is untouched and still addressable.`);
}
