// Revision lifecycle: the one rule the whole model exists to enforce is
// "never silently replace approved work" (AGENTS.md). Every function here
// returns a NEW object; none ever mutates the entity it's given. Once a
// brandversion or deliverablerevision is approved, the only way to change
// it is reviseBrandVersion/reviseDeliverableRevision, which always produce
// a new, unapproved successor — the approved original is left exactly as
// it was, forever addressable by its own id.

import { createId } from './ids.js';
import { createApproval } from './entities.js';
import { SCHEMA_VERSION } from './schema.js';

const now = () => new Date().toISOString();

export class LifecycleError extends Error {}

function assertProposable(entity, label) {
  if (entity.status === 'approved') {
    throw new LifecycleError(`${label} ${entity.id} is approved and cannot be approved again; propose a new revision from it instead.`);
  }
}

export function approveBrandVersion(version, { approvedBy, note } = {}) {
  assertProposable(version, 'brandversion');
  const approval = createApproval({ targetType: 'brandVersion', targetId: version.id, approvedBy, note });
  return { next: { ...version, status: 'approved', approval: approval.id }, approval };
}

export function approveDeliverableRevision(revision, { approvedBy, note } = {}) {
  assertProposable(revision, 'deliverablerevision');
  const approval = createApproval({ targetType: 'deliverableRevision', targetId: revision.id, approvedBy, note });
  return { next: { ...revision, status: 'approved', approval: approval.id }, approval };
}

// Produces a new brandversion that supersedes `version`. If `version` is
// approved, the successor is forced into 'proposed' (it must be reviewed
// again before it can replace approved work); if it was still draft or
// proposed, the successor keeps that same unapproved status, since nothing
// approved is being touched.
export function reviseBrandVersion(version, patch = {}) {
  const forcedStatus = version.status === 'approved' ? 'proposed' : version.status;
  return {
    ...version,
    ...patch,
    id: createId('brandversion'),
    schemaVersion: SCHEMA_VERSION,
    createdAt: now(),
    versionNumber: version.versionNumber + 1,
    status: forcedStatus,
    approval: null,
    supersedes: version.id,
  };
}

export function reviseDeliverableRevision(revision, patch = {}) {
  const forcedStatus = revision.status === 'approved' ? 'proposed' : revision.status;
  return {
    ...revision,
    ...patch,
    id: createId('deliverablerevision'),
    schemaVersion: SCHEMA_VERSION,
    createdAt: now(),
    revisionNumber: revision.revisionNumber + 1,
    status: forcedStatus,
    approval: null,
    supersedes: revision.id,
  };
}
