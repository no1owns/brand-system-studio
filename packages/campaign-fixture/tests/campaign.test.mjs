import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildNordlightBrand, buildLaunchCampaign } from '../src/index.js';
import { resolveToken, colorToCss } from '@brand-system-studio/token-engine';
import {
  validateBrand, validateBrandVersion, validateAsset, validateBrandRule, validateApplicationSystem,
  validateProject, validateCampaign, validateDeliverable, validateDeliverableRevision, validateIntentionalOverride,
  effectiveRulesForSystem,
} from '@brand-system-studio/brand-model';

test('buildNordlightBrand produces a fully valid, approved brand', () => {
  const { brand, version, rules, logo, paidSocialSystem, programmaticDisplaySystem } = buildNordlightBrand();
  assert.deepEqual(validateBrand(brand).errors, []);
  assert.deepEqual(validateBrandVersion(version).errors, []);
  assert.equal(version.status, 'approved');
  assert.deepEqual(validateAsset(logo).errors, []);
  for (const rule of rules) assert.deepEqual(validateBrandRule(rule).errors, []);
  assert.deepEqual(validateApplicationSystem(paidSocialSystem).errors, []);
  assert.equal(paidSocialSystem.ruleExceptions.length, 1, 'the paid social system declares its one rule exception');
  assert.deepEqual(validateApplicationSystem(programmaticDisplaySystem).errors, []);
  assert.equal(programmaticDisplaySystem.ruleExceptions.length, 1, 'the programmatic display system declares its own, different rule exception');
});

test('two real application systems on the same brand have independent rule exceptions that do not leak into each other', () => {
  const { rules, paidSocialSystem, programmaticDisplaySystem } = buildNordlightBrand();

  const paidSocialEffective = new Map(effectiveRulesForSystem(rules, paidSocialSystem).map(e => [e.rule.id, e]));
  const displayEffective = new Map(effectiveRulesForSystem(rules, programmaticDisplaySystem).map(e => [e.rule.id, e]));

  // Paid Social excepts rules[1] (the heading-scale recommendation) and nothing else.
  assert.equal(paidSocialEffective.get(rules[1].id).excepted, true);
  assert.equal(paidSocialEffective.get(rules[0].id).excepted, false);
  assert.equal(paidSocialEffective.get(rules[2].id).excepted, false, 'Paid Social must NOT inherit Programmatic Display\'s exception on rules[2]');

  // Programmatic Display excepts rules[2] (the light-theme preference) and nothing else.
  assert.equal(displayEffective.get(rules[2].id).excepted, true);
  assert.equal(displayEffective.get(rules[0].id).excepted, false);
  assert.equal(displayEffective.get(rules[1].id).excepted, false, 'Programmatic Display must NOT inherit Paid Social\'s exception on rules[1]');

  // Both systems fully inherit the one MANDATORY rule — neither has (or should have) an exception to it.
  assert.equal(paidSocialEffective.get(rules[0].id).excepted, false);
  assert.equal(displayEffective.get(rules[0].id).excepted, false);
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
  assert.equal(campaign.applicationSystemId, brandResult.programmaticDisplaySystem.id, 'the campaign is associated with the Programmatic Display system (it includes the display-ad deliverable)');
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
  const { renderLandingPage } = await import('@brand-system-studio/renderers');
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
