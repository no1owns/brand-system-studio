import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createId } from '../src/ids.js';
import { createBrandVersion, createDeliverableRevision } from '../src/entities.js';
import {
  approveBrandVersion, approveDeliverableRevision,
  reviseBrandVersion, reviseDeliverableRevision, LifecycleError,
} from '../src/lifecycle.js';
import { validateBrandVersion, validateDeliverableRevision, validateApproval } from '../src/schema.js';

function freshVersion() {
  return createBrandVersion({
    brandId: createId('brand'), versionNumber: 1,
    identity: { name: 'Nordlight Systems', tagline: 'x', voice: 'x', messagingPillars: [] },
    tokens: { primitive: {}, semanticByTheme: { light: {}, dark: {} }, component: {} },
  });
}

test('approving a brandversion attaches an approval and flips status, without mutating the input', () => {
  const draft = freshVersion();
  const { next, approval } = approveBrandVersion(draft, { approvedBy: 'brand-owner' });
  assert.equal(draft.status, 'draft', 'the original object must be untouched');
  assert.equal(next.status, 'approved');
  assert.equal(next.approval, approval.id);
  assert.deepEqual(validateApproval(approval).errors, []);
  assert.deepEqual(validateBrandVersion(next).errors, []);
});

test('approving an already-approved brandversion is refused', () => {
  const draft = freshVersion();
  const { next: approved } = approveBrandVersion(draft, { approvedBy: 'brand-owner' });
  assert.throws(() => approveBrandVersion(approved, { approvedBy: 'someone-else' }), LifecycleError);
});

test('revising an approved brandversion never mutates it and produces a new, unapproved successor', () => {
  const draft = freshVersion();
  const { next: approved } = approveBrandVersion(draft, { approvedBy: 'brand-owner' });
  const frozenCopy = JSON.parse(JSON.stringify(approved));

  const revised = reviseBrandVersion(approved, {
    identity: { ...approved.identity, tagline: 'A new, sharper tagline.' },
  });

  // The approved original is byte-for-byte unchanged.
  assert.deepEqual(approved, frozenCopy);
  // The successor is a genuinely new entity, not approved, pointing back at its predecessor.
  assert.notEqual(revised.id, approved.id);
  assert.equal(revised.status, 'proposed');
  assert.equal(revised.approval, null);
  assert.equal(revised.supersedes, approved.id);
  assert.equal(revised.versionNumber, approved.versionNumber + 1);
  assert.equal(revised.identity.tagline, 'A new, sharper tagline.');
  assert.deepEqual(validateBrandVersion(revised).errors, []);
});

test('revising a still-draft brandversion keeps it draft (no forced review of unapproved work)', () => {
  const draft = freshVersion();
  const revised = reviseBrandVersion(draft, { identity: { ...draft.identity, tagline: 'Still drafting.' } });
  assert.equal(revised.status, 'draft');
  assert.equal(revised.supersedes, draft.id);
});

test('the same pattern holds for deliverable revisions: approved work is never mutated in place', () => {
  const draftRevision = createDeliverableRevision({ deliverableId: createId('deliverable'), basedOnBrandVersionId: createId('brandversion'), content: { html: '<h1>Launch</h1>' } });
  const { next: approvedRevision } = approveDeliverableRevision(draftRevision, { approvedBy: 'creative-lead' });
  const frozenCopy = JSON.parse(JSON.stringify(approvedRevision));

  const reworked = reviseDeliverableRevision(approvedRevision, { content: { html: '<h1>Launch — now live</h1>' } });

  assert.deepEqual(approvedRevision, frozenCopy, 'approving, then revising, must not touch the approved object');
  assert.equal(reworked.status, 'proposed');
  assert.equal(reworked.supersedes, approvedRevision.id);
  assert.equal(reworked.revisionNumber, approvedRevision.revisionNumber + 1);
  assert.deepEqual(validateDeliverableRevision(reworked).errors, []);
});

test('a chain of three revisions preserves every earlier approved revision addressably', () => {
  const r1 = createDeliverableRevision({ deliverableId: createId('deliverable'), basedOnBrandVersionId: createId('brandversion'), content: { html: 'v1' } });
  const { next: r1approved } = approveDeliverableRevision(r1, { approvedBy: 'lead' });
  const r2 = reviseDeliverableRevision(r1approved, { content: { html: 'v2' } });
  const { next: r2approved } = approveDeliverableRevision(r2, { approvedBy: 'lead' });
  const r3 = reviseDeliverableRevision(r2approved, { content: { html: 'v3' } });

  // Walk the chain backwards by `supersedes` and confirm nothing was lost or rewritten.
  assert.equal(r3.supersedes, r2approved.id);
  assert.equal(r2approved.supersedes, r1approved.id);
  assert.equal(r1approved.supersedes, null);
  assert.equal(r1approved.content.html, 'v1', 'the first approved revision is exactly as it was approved');
  assert.equal(r2approved.content.html, 'v2');
  assert.equal(r3.status, 'proposed');
});
