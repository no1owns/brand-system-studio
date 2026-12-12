// Phase 0, Step F: a fictional B2B brand ("Nordlight Systems" — infrastructure
// monitoring, invented for this feasibility check, no real brand or client
// is involved). Built on the real token-engine and brand-model packages, not
// hand-typed JSON, so this is the same path a real brand onboarding would use.
import { buildSystem, SEED_PRESETS } from '@brand-system-studio/token-engine';
import {
  createBrand, createBrandVersion, createBrandRule, createAsset, createApplicationSystem,
  approveBrandVersion,
} from '@brand-system-studio/brand-model';

export function buildNordlightBrand() {
  const brand = createBrand({ name: 'Nordlight Systems' });

  const tokens = buildSystem(SEED_PRESETS.editorial);

  const identity = {
    name: 'Nordlight Systems',
    tagline: 'Infrastructure that stays boring on purpose.',
    voice: 'plain, confident, low-hype — we earn trust by being right, not by being loud',
    messagingPillars: ['reliability', 'transparency', 'operator-first'],
  };

  const logo = createAsset({
    brandId: brand.id,
    name: 'Primary mark',
    kind: 'logo',
    fileRef: 'packages/campaign-fixture/assets/nordlight-mark.svg',
    tags: ['logo', 'primary'],
  });

  const rules = [
    createBrandRule({
      brandId: brand.id,
      description: 'Never place the primary mark over a busy photograph without a solid-color safe area behind it.',
      severity: 'mandatory',
      appliesTo: [logo.id],
    }),
    createBrandRule({
      brandId: brand.id,
      description: 'Prefer the editorial type scale’s heading.1 size for hero headlines.',
      severity: 'recommended',
      appliesTo: ['semantic.typography.heading.1'],
    }),
    createBrandRule({
      brandId: brand.id,
      description: 'Default to the light theme for in-product and web surfaces unless the deliverable is an out-of-home or dark-environment placement.',
      severity: 'preference',
      appliesTo: ['semantic.color.surface.default'],
    }),
  ];

  let version = createBrandVersion({
    brandId: brand.id,
    versionNumber: 1,
    identity,
    tokens,
    ruleIds: rules.map(r => r.id),
    assetIds: [logo.id],
  });
  const { next: approvedVersion } = approveBrandVersion(version, {
    approvedBy: 'brand-owner',
    note: 'Phase 0 feasibility fixture — fictional brand.',
  });

  brand.versionIds.push(approvedVersion.id);
  brand.currentVersionId = approvedVersion.id;

  // Application system 1: paid social needs a shorter headline than the
  // brand's own recommended type-scale rule allows, so it takes a declared
  // exception instead of silently ignoring the rule.
  const paidSocialSystem = createApplicationSystem({
    brandId: brand.id,
    brandVersionId: approvedVersion.id,
    name: 'Paid Social',
    ruleExceptions: [
      {
        ruleId: rules[1].id,
        reason: 'Instagram and LinkedIn feed creative wraps a heading.1-sized headline to three lines on mobile; using heading.2 instead to keep it to two.',
      },
    ],
  });

  // Application system 2 (Phase 1A): programmatic display ads. Different
  // channel constraint from paid social — here it's the light-theme
  // PREFERENCE rule (rules[2]) that doesn't fit: the rule's own text
  // carves out an exception for "out-of-home or dark-environment
  // placement," and a 300x250 banner sitting inside an ad network's dark
  // product-screenshot template is exactly that. This is the system-level
  // policy counterpart to the display-ad deliverable's own content-level
  // IntentionalOverride (campaign.js) — two different mechanisms
  // independently justifying the same real-world deviation.
  const programmaticDisplaySystem = createApplicationSystem({
    brandId: brand.id,
    brandVersionId: approvedVersion.id,
    name: 'Programmatic Display',
    ruleExceptions: [
      {
        ruleId: rules[2].id,
        reason: 'Display placements render inside third-party ad network templates with dark product-screenshot surrounds — a dark-environment placement, which the rule itself exempts.',
      },
    ],
  });

  return { brand, version: approvedVersion, identity, tokens, logo, rules, paidSocialSystem, programmaticDisplaySystem };
}
