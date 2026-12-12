import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildNordlightBrand } from '../src/brand.js';
import { buildLaunchCampaign } from '../src/campaign.js';
import { resolveToken } from '../../token-engine/src/tokens/project.js';
import { colorToCss } from '../../token-engine/src/tokens/serialize.js';
import {
  validateBrand, validateBrandVersion, validateAsset, validateBrandRule, validateApplicationSystem,
  validateProject, validateCampaign, validateDeliverable, validateDeliverableRevision, validateIntentionalOverride,
} from '../../brand-model/src/schema.js';

test('buildNordlightBrand produces a fully valid, approved brand', () => {
  const { brand, version, rules, logo, paidSocialSystem } = buildNordlightBrand();
  assert.deepEqual(validateBrand(brand).errors, []);
  assert.deepEqual(validateBrandVersion(version).errors, []);
  assert.equal(version.status, 'approved');
  assert.deepEqual(validateAsset(logo).errors, []);
  for (const rule of rules) assert.deepEqual(validateBrandRule(rule).errors, []);
  assert.deepEqual(validateApplicationSystem(paidSocialSystem).errors, []);
  assert.equal(paidSocialSystem.ruleExceptions.length, 1, 'the paid social system declares its one rule exception');
});

test('the brand declares all three rule severities (mandatory/recommended/preference)', () => {
  const { rules } = buildNordlightBrand();
  const severities = new Set(rules.map(r => r.severity));
  assert.ok(severities.has('mandatory'));
  assert.ok(severities.has('recommended'));
  assert.ok(severities.has('preference'));
});

test('buildLaunchCampaign produces one project, one campaign, and four valid deliverables', () => {
  const brandResult = buildNordlightBrand();
  const { project, campaign, deliverables, revisions, overrides } = buildLaunchCampaign(brandResult);

  assert.deepEqual(validateProject(project).errors, []);
  assert.deepEqual(validateCampaign(campaign).errors, []);
  assert.equal(deliverables.length, 4);
  assert.deepEqual(new Set(deliverables.map(d => d.channel)), new Set(['landing-page', 'social', 'display-ad', 'email']));
  for (const d of deliverables) assert.deepEqual(validateDeliverable(d).errors, []);
  for (const r of revisions) {
    assert.deepEqual(validateDeliverableRevision(r).errors, []);
    assert.equal(r.status, 'approved', 'all four deliverables start out approved, for Step G to then impact');
  }
  assert.equal(overrides.length, 2, 'the display ad records two intentional overrides (background + its dependent text color)');
  for (const o of overrides) assert.deepEqual(validateIntentionalOverride(o).errors, []);
});

test('every deliverable depends on at least one real token path, asserted against the live token system', () => {
  const brandResult = buildNordlightBrand();
  const { deliverables } = buildLaunchCampaign(brandResult);
  for (const deliverable of deliverables) {
    const tokenDeps = deliverable.dependsOn.filter(d => d.type === 'token');
    assert.ok(tokenDeps.length > 0, `${deliverable.channel} declares no token dependency`);
    for (const dep of tokenDeps) {
      const r = resolveToken(dep.path, brandResult.tokens, 'light');
      assert.ok(r.ok, `${deliverable.channel}'s declared dependency ${dep.path} does not actually resolve`);
    }
  }
});

test('the landing page render embeds the SAME resolved color the token system currently holds, not a copied value', async () => {
  const brandResult = buildNordlightBrand();
  const { revisions, deliverables } = buildLaunchCampaign(brandResult);
  const landingPage = revisions.find(r => r.deliverableId === deliverables.find(d => d.channel === 'landing-page').id);

  const liveAction = colorToCss(resolveToken('semantic.color.action.primary', brandResult.tokens, 'light').value);
  assert.ok(landingPage.content.html.includes(liveAction), 'the rendered HTML must contain the live resolved action color');

  // Prove this isn't coincidental: mutate the token system and re-render — the embedded color must change to match.
  const brandResult2 = buildNordlightBrand();
  brandResult2.tokens.primitive.color.brand['600'].$value = { colorSpace: 'srgb', components: [0, 0, 0], alpha: 1, hex: '#000000' };
  const { renderLandingPage } = await import('../src/renderAdapters.js');
  const rerendered = renderLandingPage(brandResult2.tokens, 'light', brandResult2.identity, { logoRef: brandResult2.logo.fileRef });
  assert.ok(rerendered.includes('#000000'), 'changing the underlying token must change the rendered output');
  assert.ok(!rerendered.includes(liveAction), 'the rendered output must not still show the old color after the token changed');
});

test('the display ad’s recorded overrides match what is actually rendered, and are distinct from the brand default', () => {
  const brandResult = buildNordlightBrand();
  const { revisions, deliverables, overrides } = buildLaunchCampaign(brandResult);
  const displayAd = revisions.find(r => r.deliverableId === deliverables.find(d => d.channel === 'display-ad').id);
  const brandDefaultSurface = colorToCss(resolveToken('semantic.color.surface.default', brandResult.tokens, 'light').value);

  const surfaceOverride = overrides.find(o => o.target.path === 'semantic.color.surface.default');
  assert.ok(surfaceOverride, 'a surface.default override must be recorded');
  assert.notEqual(surfaceOverride.overrideValue, brandDefaultSurface, 'the override must actually differ from the brand default');
  assert.ok(displayAd.content.html.includes(surfaceOverride.overrideValue), 'the rendered ad must use the recorded override value');
  assert.ok(!displayAd.content.html.includes(brandDefaultSurface), 'the rendered ad must NOT use the brand default it overrode');
});
