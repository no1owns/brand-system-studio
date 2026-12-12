import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createBrand, createBrandRule, createApplicationSystem } from '../src/entities.js';
import { effectiveRulesForSystem } from '../src/applicationSystems.js';

function fixture() {
  const brand = createBrand({ name: 'Test Brand' });
  const rules = [
    createBrandRule({ brandId: brand.id, description: 'Rule A (mandatory)', severity: 'mandatory', appliesTo: [] }),
    createBrandRule({ brandId: brand.id, description: 'Rule B (recommended)', severity: 'recommended', appliesTo: [] }),
    createBrandRule({ brandId: brand.id, description: 'Rule C (preference)', severity: 'preference', appliesTo: [] }),
  ];
  return { brand, rules };
}

test('a system with no exceptions inherits every parent rule, unexcepted', () => {
  const { brand, rules } = fixture();
  const system = createApplicationSystem({ brandId: brand.id, brandVersionId: 'brandversion_x', name: 'Plain System' });

  const effective = effectiveRulesForSystem(rules, system);
  assert.equal(effective.length, 3);
  for (const e of effective) {
    assert.equal(e.excepted, false);
    assert.equal(e.reason, null);
  }
});

test('a system exception overrides exactly the one named rule, leaving the others inherited', () => {
  const { brand, rules } = fixture();
  const system = createApplicationSystem({
    brandId: brand.id, brandVersionId: 'brandversion_x', name: 'System With One Exception',
    ruleExceptions: [{ ruleId: rules[1].id, reason: 'Rule B does not apply to this channel.' }],
  });

  const effective = effectiveRulesForSystem(rules, system);
  const byRuleId = new Map(effective.map(e => [e.rule.id, e]));

  assert.equal(byRuleId.get(rules[0].id).excepted, false, 'Rule A must still be inherited');
  assert.equal(byRuleId.get(rules[1].id).excepted, true, 'Rule B must be excepted');
  assert.equal(byRuleId.get(rules[1].id).reason, 'Rule B does not apply to this channel.');
  assert.equal(byRuleId.get(rules[2].id).excepted, false, 'Rule C must still be inherited');
});

test('two systems sharing the same parent brand do not leak exceptions into each other', () => {
  const { brand, rules } = fixture();
  const systemA = createApplicationSystem({
    brandId: brand.id, brandVersionId: 'brandversion_x', name: 'System A',
    ruleExceptions: [{ ruleId: rules[0].id, reason: 'System A exception on Rule A.' }],
  });
  const systemB = createApplicationSystem({
    brandId: brand.id, brandVersionId: 'brandversion_x', name: 'System B',
    ruleExceptions: [{ ruleId: rules[2].id, reason: 'System B exception on Rule C.' }],
  });

  const effectiveA = new Map(effectiveRulesForSystem(rules, systemA).map(e => [e.rule.id, e]));
  const effectiveB = new Map(effectiveRulesForSystem(rules, systemB).map(e => [e.rule.id, e]));

  // System A's own exception applies only within A.
  assert.equal(effectiveA.get(rules[0].id).excepted, true);
  assert.equal(effectiveB.get(rules[0].id).excepted, false, 'System A exception on Rule A must NOT leak into System B');

  // System B's own exception applies only within B.
  assert.equal(effectiveB.get(rules[2].id).excepted, true);
  assert.equal(effectiveA.get(rules[2].id).excepted, false, 'System B exception on Rule C must NOT leak into System A');

  // Neither system touches Rule B at all.
  assert.equal(effectiveA.get(rules[1].id).excepted, false);
  assert.equal(effectiveB.get(rules[1].id).excepted, false);

  // The two systems' own stored ruleExceptions arrays are genuinely distinct objects.
  assert.notEqual(systemA.ruleExceptions, systemB.ruleExceptions);
  assert.equal(systemA.ruleExceptions.some(e => e.ruleId === rules[2].id), false, 'System A must not have acquired System B\'s exception');
  assert.equal(systemB.ruleExceptions.some(e => e.ruleId === rules[0].id), false, 'System B must not have acquired System A\'s exception');
});

test('an exception naming a rule id that is not in the given rule set is simply ignored, not an error', () => {
  const { brand, rules } = fixture();
  const system = createApplicationSystem({
    brandId: brand.id, brandVersionId: 'brandversion_x', name: 'System',
    ruleExceptions: [{ ruleId: 'brandrule_00000000-0000-0000-0000-000000000000', reason: 'A rule that does not exist in this set.' }],
  });

  const effective = effectiveRulesForSystem(rules, system);
  assert.equal(effective.length, 3);
  assert.ok(effective.every(e => e.excepted === false));
});
