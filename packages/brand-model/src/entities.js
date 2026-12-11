// Factories that stamp a new entity with a stable id, the current
// schemaVersion, and a createdAt timestamp. These produce plain, immutable
// value objects (see ./lifecycle.js for how revisions/versions change over
// time) — nothing here mutates an existing entity.

import { createId } from './ids.js';
import { SCHEMA_VERSION } from './schema.js';

const now = () => new Date().toISOString();

export function createBrand({ name }) {
  return { id: createId('brand'), schemaVersion: SCHEMA_VERSION, createdAt: now(), name, versionIds: [], currentVersionId: null };
}

export function createAsset({ brandId, name, kind, fileRef, tags = [] }) {
  return { id: createId('asset'), schemaVersion: SCHEMA_VERSION, createdAt: now(), brandId, name, kind, fileRef, tags };
}

export function createBrandRule({ brandId, description, severity, appliesTo = [] }) {
  return { id: createId('brandrule'), schemaVersion: SCHEMA_VERSION, createdAt: now(), brandId, description, severity, appliesTo };
}

export function createBrandVersion({ brandId, versionNumber, identity, tokens, ruleIds = [], assetIds = [], supersedes = null }) {
  return {
    id: createId('brandversion'), schemaVersion: SCHEMA_VERSION, createdAt: now(),
    brandId, versionNumber, status: 'draft', identity, tokens, ruleIds, assetIds, approval: null, supersedes,
  };
}

export function createApplicationSystem({ brandId, brandVersionId, name, tokenOverrides = [], ruleExceptions = [] }) {
  return {
    id: createId('applicationsystem'), schemaVersion: SCHEMA_VERSION, createdAt: now(),
    brandId, brandVersionId, name, tokenOverrides, ruleExceptions,
  };
}

export function createProject({ brandId, name }) {
  return { id: createId('project'), schemaVersion: SCHEMA_VERSION, createdAt: now(), brandId, name, campaignIds: [] };
}

export function createCampaign({ projectId, brandVersionId, applicationSystemId = null, name, brief }) {
  return {
    id: createId('campaign'), schemaVersion: SCHEMA_VERSION, createdAt: now(),
    projectId, brandVersionId, applicationSystemId, name, brief, deliverableIds: [],
  };
}

export function createDeliverable({ campaignId, channel, name, dependsOn = [] }) {
  return {
    id: createId('deliverable'), schemaVersion: SCHEMA_VERSION, createdAt: now(),
    campaignId, channel, name, dependsOn, revisionIds: [], currentRevisionId: null,
  };
}

export function createDeliverableRevision({ deliverableId, basedOnBrandVersionId, content, supersedes = null }) {
  const supersededNumber = supersedes?.revisionNumber ?? 0;
  return {
    id: createId('deliverablerevision'), schemaVersion: SCHEMA_VERSION, createdAt: now(),
    deliverableId, basedOnBrandVersionId, revisionNumber: supersededNumber + 1,
    status: 'draft', content, overrideIds: [], approval: null,
    supersedes: supersedes?.id ?? null,
  };
}

export function createIntentionalOverride({ deliverableRevisionId, target, overrideValue, reason }) {
  return {
    id: createId('override'), schemaVersion: SCHEMA_VERSION, createdAt: now(),
    deliverableRevisionId, target, overrideValue, reason,
  };
}

export function createApproval({ targetType, targetId, approvedBy, note }) {
  return { id: createId('approval'), schemaVersion: SCHEMA_VERSION, createdAt: now(), targetType, targetId, approvedBy, note };
}
