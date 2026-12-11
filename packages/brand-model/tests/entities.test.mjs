import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createId, isValidId, kindOf } from '../src/ids.js';
import {
  validateBrand, validateAsset, validateBrandRule, validateBrandVersion,
  validateApplicationSystem, validateProject, validateCampaign,
  validateDeliverable, validateDeliverableRevision, validateApproval,
  validateIntentionalOverride, validateEntity,
} from '../src/schema.js';
import {
  createBrand, createAsset, createBrandRule, createBrandVersion,
  createApplicationSystem, createProject, createCampaign,
  createDeliverable, createDeliverableRevision, createIntentionalOverride,
} from '../src/entities.js';

test('createId produces ids that round-trip through kindOf/isValidId', () => {
  const id = createId('brand');
  assert.equal(kindOf(id), 'brand');
  assert.ok(isValidId(id, 'brand'));
  assert.ok(!isValidId(id, 'asset'));
});

test('createId rejects an unknown kind', () => {
  assert.throws(() => createId('nonsense'));
});

test('createBrand produces a valid, empty brand', () => {
  const brand = createBrand({ name: 'Nordlight Systems' });
  assert.deepEqual(validateBrand(brand).errors, []);
  assert.equal(brand.versionIds.length, 0);
  assert.equal(brand.currentVersionId, null);
});

test('createAsset / createBrandRule validate cleanly against a real brand', () => {
  const brand = createBrand({ name: 'Nordlight Systems' });
  const asset = createAsset({ brandId: brand.id, name: 'Primary mark', kind: 'logo', fileRef: 'assets/nordlight/mark.svg' });
  const rule = createBrandRule({ brandId: brand.id, description: 'Never place the mark on a busy photograph.', severity: 'mandatory', appliesTo: [asset.id] });
  assert.deepEqual(validateAsset(asset).errors, []);
  assert.deepEqual(validateBrandRule(rule).errors, []);
});

test('createBrandVersion validates and defaults to draft status', () => {
  const brand = createBrand({ name: 'Nordlight Systems' });
  const version = createBrandVersion({
    brandId: brand.id, versionNumber: 1,
    identity: { name: 'Nordlight Systems', tagline: 'Infrastructure that stays boring on purpose.', voice: 'plain, confident, low-hype', messagingPillars: ['reliability', 'transparency'] },
    tokens: { primitive: {}, semanticByTheme: { light: {}, dark: {} }, component: {} },
  });
  assert.deepEqual(validateBrandVersion(version).errors, []);
  assert.equal(version.status, 'draft');
  assert.equal(version.approval, null);
});

test('a brandversion missing required fields fails validation with a specific error', () => {
  const bogus = { id: createId('brandversion'), schemaVersion: '0.1.0', createdAt: new Date().toISOString(), brandId: createId('brand'), versionNumber: 1, status: 'draft' };
  const { errors } = validateBrandVersion(bogus);
  assert.ok(errors.some((e) => e.includes('identity')));
  assert.ok(errors.some((e) => e.includes('tokens')));
});

test('createApplicationSystem requires a reason on every rule exception', () => {
  const brand = createBrand({ name: 'Nordlight Systems' });
  const rule = createBrandRule({ brandId: brand.id, description: 'Body copy is always lowercase sentence case.', severity: 'recommended' });
  const good = createApplicationSystem({ brandId: brand.id, brandVersionId: createId('brandversion'), name: 'Paid social', ruleExceptions: [{ ruleId: rule.id, reason: 'Platform requires title case headlines.' }] });
  assert.deepEqual(validateApplicationSystem(good).errors, []);
  const bad = createApplicationSystem({ brandId: brand.id, brandVersionId: createId('brandversion'), name: 'Paid social', ruleExceptions: [{ ruleId: rule.id }] });
  assert.ok(validateApplicationSystem(bad).errors.some((e) => e.includes('reason')));
});

test('project -> campaign -> deliverable chain validates with correct cross-references', () => {
  const brand = createBrand({ name: 'Nordlight Systems' });
  const brandVersionId = createId('brandversion');
  const project = createProject({ brandId: brand.id, name: 'Q1 launch' });
  const campaign = createCampaign({ projectId: project.id, brandVersionId, name: 'Flagship launch', brief: 'Introduce the new monitoring product line.' });
  const deliverable = createDeliverable({ campaignId: campaign.id, channel: 'landing-page', name: 'Launch landing page', dependsOn: [{ type: 'token', path: 'semantic.color.brand.accent' }] });
  assert.deepEqual(validateProject(project).errors, []);
  assert.deepEqual(validateCampaign(campaign).errors, []);
  assert.deepEqual(validateDeliverable(deliverable).errors, []);
});

test('a deliverable dependency of an unknown type fails validation', () => {
  const campaign = createCampaign({ projectId: createId('project'), brandVersionId: createId('brandversion'), name: 'x', brief: 'x' });
  const deliverable = createDeliverable({ campaignId: campaign.id, channel: 'email', name: 'x', dependsOn: [{ type: 'nonsense' }] });
  const { errors } = validateDeliverable(deliverable);
  assert.ok(errors.some((e) => e.includes('type must be')));
});

test('createDeliverableRevision starts at revisionNumber 1 with no predecessor', () => {
  const revision = createDeliverableRevision({ deliverableId: createId('deliverable'), basedOnBrandVersionId: createId('brandversion'), content: { html: '<h1>hi</h1>' } });
  assert.equal(revision.revisionNumber, 1);
  assert.equal(revision.supersedes, null);
  assert.deepEqual(validateDeliverableRevision(revision).errors, []);
});

test('createIntentionalOverride validates against its target dependency shape', () => {
  const override = createIntentionalOverride({
    deliverableRevisionId: createId('deliverablerevision'),
    target: { type: 'token', path: 'semantic.color.surface.default' },
    overrideValue: '#0a0a0a',
    reason: 'This hero image needs true black behind it to avoid banding.',
  });
  assert.deepEqual(validateIntentionalOverride(override).errors, []);
});

test('validateEntity dispatches on the id kind without the caller naming the type', () => {
  const brand = createBrand({ name: 'Nordlight Systems' });
  assert.deepEqual(validateEntity(brand).errors, []);
  assert.ok(validateEntity({ id: 'not-a-real-id' }).errors[0].includes('cannot determine kind'));
});
