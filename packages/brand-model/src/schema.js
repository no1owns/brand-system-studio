// Canonical brand/campaign/production domain model — Phase 0, Step D.
//
// Framework-free by design (see ../../docs/architecture.md "canonical brand
// data must remain usable independently of the workspace UI"): plain data
// shapes, explicit schemaVersion on every entity, stable kind-prefixed IDs
// (./ids.js), and validators that return {errors} rather than throwing, so a
// caller can decide how to surface a problem. Entities are treated as
// immutable value objects; see ./lifecycle.js for how revisions change.

import { isValidId, kindOf } from './ids.js';

// 0.2.0 (Phase 1A): added 'messaging' as a valid Dependency type (see
// validateDependency below) — additive, every 0.1.0-shaped entity remains
// structurally valid except for its stamped schemaVersion string itself,
// which a loader must migrate on read (see docs/DECISIONS.md D12 and the
// persistence contract's migration responsibility, packages/persistence).
export const SCHEMA_VERSION = '0.2.0';

const STRING = (v) => typeof v === 'string' && v.length > 0;
const OPTIONAL_STRING = (v) => v === undefined || typeof v === 'string';
const ISO_DATE = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const ARRAY = (v) => Array.isArray(v);

function base(entity, kind, errors) {
  if (!entity || typeof entity !== 'object') { errors.push(`${kind}: must be an object`); return; }
  if (!isValidId(entity.id, kind)) errors.push(`${kind}: id must be a valid ${kind}_<uuid> identifier`);
  if (entity.schemaVersion !== SCHEMA_VERSION) errors.push(`${kind}: schemaVersion must be "${SCHEMA_VERSION}", got ${JSON.stringify(entity.schemaVersion)}`);
  if (!ISO_DATE(entity.createdAt)) errors.push(`${kind}: createdAt must be an ISO date string`);
}

export const RULE_SEVERITIES = ['mandatory', 'recommended', 'preference'];
export const APPROVAL_TARGET_TYPES = ['brandVersion', 'deliverableRevision'];
export const REVISION_STATUSES = ['draft', 'proposed', 'approved'];
export const DELIVERABLE_CHANNELS = ['landing-page', 'social', 'display-ad', 'email', 'presentation', 'print', 'event'];

export function validateBrand(brand) {
  const errors = [];
  base(brand, 'brand', errors);
  if (!STRING(brand?.name)) errors.push('brand: name is required');
  if (!ARRAY(brand?.versionIds)) errors.push('brand: versionIds must be an array (may be empty)');
  if (brand?.currentVersionId !== null && !isValidId(brand?.currentVersionId, 'brandversion')) {
    errors.push('brand: currentVersionId must be a brandversion id or null');
  }
  return { errors };
}

export function validateAsset(asset) {
  const errors = [];
  base(asset, 'asset', errors);
  if (!isValidId(asset?.brandId, 'brand')) errors.push('asset: brandId must reference a brand');
  if (!STRING(asset?.name)) errors.push('asset: name is required');
  if (!STRING(asset?.kind)) errors.push('asset: kind is required (e.g. "logo", "icon", "image")');
  if (!STRING(asset?.fileRef)) errors.push('asset: fileRef is required (a repo-relative path to the actual file)');
  if (!ARRAY(asset?.tags)) errors.push('asset: tags must be an array (may be empty)');
  return { errors };
}

export function validateBrandRule(rule) {
  const errors = [];
  base(rule, 'brandrule', errors);
  if (!isValidId(rule?.brandId, 'brand')) errors.push('brandrule: brandId must reference a brand');
  if (!STRING(rule?.description)) errors.push('brandrule: description is required');
  if (!RULE_SEVERITIES.includes(rule?.severity)) errors.push(`brandrule: severity must be one of ${RULE_SEVERITIES.join(', ')}`);
  if (!ARRAY(rule?.appliesTo)) errors.push('brandrule: appliesTo must be an array of token paths or asset ids');
  return { errors };
}

export function validateBrandVersion(version) {
  const errors = [];
  base(version, 'brandversion', errors);
  if (!isValidId(version?.brandId, 'brand')) errors.push('brandversion: brandId must reference a brand');
  if (typeof version?.versionNumber !== 'number' || version.versionNumber < 1) errors.push('brandversion: versionNumber must be a positive integer');
  if (!REVISION_STATUSES.includes(version?.status)) errors.push(`brandversion: status must be one of ${REVISION_STATUSES.join(', ')}`);
  if (!version?.identity || typeof version.identity !== 'object') errors.push('brandversion: identity is required (name, tagline, voice, messagingPillars)');
  if (!version?.tokens || typeof version.tokens !== 'object') errors.push('brandversion: tokens is required (a token-engine system document)');
  if (!ARRAY(version?.ruleIds)) errors.push('brandversion: ruleIds must be an array');
  if (!ARRAY(version?.assetIds)) errors.push('brandversion: assetIds must be an array');
  if (version?.approval !== null && version?.approval !== undefined && !isValidId(version.approval, 'approval')) {
    errors.push('brandversion: approval must be an approval id or null');
  }
  if (version?.supersedes !== undefined && version?.supersedes !== null && !isValidId(version.supersedes, 'brandversion')) {
    errors.push('brandversion: supersedes must be a brandversion id or null');
  }
  return { errors };
}

export function validateApplicationSystem(system) {
  const errors = [];
  base(system, 'applicationsystem', errors);
  if (!isValidId(system?.brandId, 'brand')) errors.push('applicationsystem: brandId must reference a brand');
  if (!isValidId(system?.brandVersionId, 'brandversion')) errors.push('applicationsystem: brandVersionId must reference a brandversion');
  if (!STRING(system?.name)) errors.push('applicationsystem: name is required');
  if (!ARRAY(system?.tokenOverrides)) errors.push('applicationsystem: tokenOverrides must be an array');
  if (!ARRAY(system?.ruleExceptions)) errors.push('applicationsystem: ruleExceptions must be an array');
  for (const exc of system?.ruleExceptions ?? []) {
    if (!isValidId(exc?.ruleId, 'brandrule')) errors.push('applicationsystem: every ruleException needs a valid ruleId');
    if (!STRING(exc?.reason)) errors.push('applicationsystem: every ruleException needs a reason');
  }
  return { errors };
}

export function validateProject(project) {
  const errors = [];
  base(project, 'project', errors);
  if (!isValidId(project?.brandId, 'brand')) errors.push('project: brandId must reference a brand');
  if (!STRING(project?.name)) errors.push('project: name is required');
  if (!ARRAY(project?.campaignIds)) errors.push('project: campaignIds must be an array');
  return { errors };
}

export function validateCampaign(campaign) {
  const errors = [];
  base(campaign, 'campaign', errors);
  if (!isValidId(campaign?.projectId, 'project')) errors.push('campaign: projectId must reference a project');
  if (!isValidId(campaign?.brandVersionId, 'brandversion')) errors.push('campaign: brandVersionId must reference a brandversion');
  if (campaign?.applicationSystemId !== undefined && campaign?.applicationSystemId !== null && !isValidId(campaign.applicationSystemId, 'applicationsystem')) {
    errors.push('campaign: applicationSystemId must be an applicationsystem id or null');
  }
  if (!STRING(campaign?.name)) errors.push('campaign: name is required');
  if (!STRING(campaign?.brief)) errors.push('campaign: brief is required');
  if (!ARRAY(campaign?.deliverableIds)) errors.push('campaign: deliverableIds must be an array');
  return { errors };
}

// Phase 1A: 'messaging' added as a fourth dependency type (brand identity
// fields — tagline, voice, name, messagingPillars — are real render inputs,
// same as a token or asset; see renderAdapters.js and docs/DECISIONS.md
// D12). No "template" type yet — no entity in this model represents a
// template, so adding one now would be speculative, not a real consumer.
export const DEPENDENCY_TYPES = ['token', 'rule', 'asset', 'messaging'];
const MESSAGING_FIELDS = ['name', 'tagline', 'voice', 'messagingPillars'];

export function validateDependency(dep) {
  const errors = [];
  if (!dep || typeof dep !== 'object') { errors.push('dependency: must be an object'); return { errors }; }
  if (!DEPENDENCY_TYPES.includes(dep.type)) errors.push(`dependency: type must be one of ${DEPENDENCY_TYPES.join(', ')}`);
  if (dep.type === 'token' && !STRING(dep.path)) errors.push('dependency: a token dependency needs a path');
  if (dep.type === 'rule' && !isValidId(dep.id, 'brandrule')) errors.push('dependency: a rule dependency needs a brandrule id');
  if (dep.type === 'asset' && !isValidId(dep.id, 'asset')) errors.push('dependency: an asset dependency needs an asset id');
  if (dep.type === 'messaging' && !MESSAGING_FIELDS.includes(dep.field)) errors.push(`dependency: a messaging dependency needs field to be one of ${MESSAGING_FIELDS.join(', ')}`);
  return { errors };
}

export function validateDeliverable(deliverable) {
  const errors = [];
  base(deliverable, 'deliverable', errors);
  if (!isValidId(deliverable?.campaignId, 'campaign')) errors.push('deliverable: campaignId must reference a campaign');
  if (!DELIVERABLE_CHANNELS.includes(deliverable?.channel)) errors.push(`deliverable: channel must be one of ${DELIVERABLE_CHANNELS.join(', ')}`);
  if (!STRING(deliverable?.name)) errors.push('deliverable: name is required');
  if (!ARRAY(deliverable?.revisionIds)) errors.push('deliverable: revisionIds must be an array');
  if (deliverable?.currentRevisionId !== null && !isValidId(deliverable?.currentRevisionId, 'deliverablerevision')) {
    errors.push('deliverable: currentRevisionId must be a deliverablerevision id or null');
  }
  for (const dep of deliverable?.dependsOn ?? []) errors.push(...validateDependency(dep).errors);
  if (!ARRAY(deliverable?.dependsOn)) errors.push('deliverable: dependsOn must be an array');
  return { errors };
}

export function validateIntentionalOverride(override) {
  const errors = [];
  base(override, 'override', errors);
  if (!isValidId(override?.deliverableRevisionId, 'deliverablerevision')) errors.push('override: deliverableRevisionId must reference a deliverablerevision');
  errors.push(...validateDependency(override?.target ?? {}).errors.map((e) => e.replace('dependency:', 'override.target:')));
  if (!STRING(override?.reason)) errors.push('override: reason is required');
  if (override?.overrideValue === undefined) errors.push('override: overrideValue is required');
  return { errors };
}

export function validateDeliverableRevision(revision) {
  const errors = [];
  base(revision, 'deliverablerevision', errors);
  if (!isValidId(revision?.deliverableId, 'deliverable')) errors.push('deliverablerevision: deliverableId must reference a deliverable');
  if (!isValidId(revision?.basedOnBrandVersionId, 'brandversion')) errors.push('deliverablerevision: basedOnBrandVersionId must reference a brandversion');
  if (typeof revision?.revisionNumber !== 'number' || revision.revisionNumber < 1) errors.push('deliverablerevision: revisionNumber must be a positive integer');
  if (!REVISION_STATUSES.includes(revision?.status)) errors.push(`deliverablerevision: status must be one of ${REVISION_STATUSES.join(', ')}`);
  if (!revision?.content || typeof revision.content !== 'object') errors.push('deliverablerevision: content is required (render-adapter payload)');
  if (!ARRAY(revision?.overrideIds)) errors.push('deliverablerevision: overrideIds must be an array');
  if (revision?.supersedes !== undefined && revision?.supersedes !== null && !isValidId(revision.supersedes, 'deliverablerevision')) {
    errors.push('deliverablerevision: supersedes must be a deliverablerevision id or null');
  }
  if (revision?.approval !== null && revision?.approval !== undefined && !isValidId(revision.approval, 'approval')) {
    errors.push('deliverablerevision: approval must be an approval id or null');
  }
  return { errors };
}

export function validateApproval(approval) {
  const errors = [];
  base(approval, 'approval', errors);
  if (!APPROVAL_TARGET_TYPES.includes(approval?.targetType)) errors.push(`approval: targetType must be one of ${APPROVAL_TARGET_TYPES.join(', ')}`);
  const expectedKind = approval?.targetType === 'brandVersion' ? 'brandversion' : 'deliverablerevision';
  if (!isValidId(approval?.targetId, expectedKind)) errors.push(`approval: targetId must be a valid ${expectedKind} id matching targetType`);
  if (!STRING(approval?.approvedBy)) errors.push('approval: approvedBy is required');
  if (!OPTIONAL_STRING(approval?.note)) errors.push('approval: note must be a string if present');
  return { errors };
}

const VALIDATORS = {
  brand: validateBrand,
  brandversion: validateBrandVersion,
  asset: validateAsset,
  brandrule: validateBrandRule,
  applicationsystem: validateApplicationSystem,
  project: validateProject,
  campaign: validateCampaign,
  deliverable: validateDeliverable,
  deliverablerevision: validateDeliverableRevision,
  approval: validateApproval,
  override: validateIntentionalOverride,
};

// Dispatches on entity.id's kind prefix, so a caller holding a mixed bag of
// entities (as Step H's portable export package will) can validate each
// without the caller case-switching on entity type directly.
export function validateEntity(entity) {
  const kind = kindOf(entity?.id);
  if (!kind || !VALIDATORS[kind]) return { errors: [`entity: cannot determine kind from id ${JSON.stringify(entity?.id)}`] };
  return VALIDATORS[kind](entity);
}
