// Phase 0, Step F: one project, one campaign, four connected deliverables —
// each a render, not a hand-duplicated screenshot, of the same brand
// reference (see @brand-system-studio/renderers) — plus one recorded
// intentional override on the display ad.
import {
  createProject, createCampaign, createDeliverable, createDeliverableRevision,
  createIntentionalOverride, approveDeliverableRevision,
} from '@brand-system-studio/brand-model';
import { renderLandingPage, renderSocialGraphic, renderDisplayAd, renderEmail } from '@brand-system-studio/renderers';

const THEME = 'light';
// A deliberate creative exception: the display ad's background needs to be
// near-black, not the brand's default light surface, to read against the
// product screenshot it will sit beside in the ad network's template —
// recorded as an IntentionalOverride, not a silent one-off hex edit.
const DISPLAY_AD_OVERRIDE = { 'semantic.color.surface.default': '#0a0a0a', 'semantic.color.text.primary': '#f5f5f5' };

export function buildLaunchCampaign({ brand, version, identity, tokens, logo, rules, programmaticDisplaySystem }) {
  // Phase 1A: the mandatory rule governing the primary mark's placement
  // (brand.js's rules[0]) — declared as a real dependency below on the one
  // deliverable that actually embeds the logo, so a rule revision can be
  // tested against a real consumer, not a synthetic one.
  const logoSafeAreaRule = rules[0];
  const project = createProject({ brandId: brand.id, name: 'Q1 Monitoring Launch' });

  // Phase 1A: this campaign includes a display-ad deliverable, so it's
  // associated with the Programmatic Display application system — the
  // campaign-level mechanism that pulls in that system's rule exceptions
  // (see docs/DECISIONS.md D13).
  const campaign = createCampaign({
    projectId: project.id,
    brandVersionId: version.id,
    applicationSystemId: programmaticDisplaySystem.id,
    name: 'Flagship Monitoring Launch',
    brief: 'Introduce Nordlight’s new always-on infrastructure monitoring line to platform engineering teams at mid-size companies.',
  });

  const deliverableSpecs = [
    {
      channel: 'landing-page',
      name: 'Launch landing page',
      dependsOn: [
        { type: 'token', path: 'semantic.color.surface.default' },
        { type: 'token', path: 'semantic.color.action.primary' },
        { type: 'token', path: 'semantic.typography.heading.1' },
        { type: 'asset', id: logo.id },
        { type: 'rule', id: logoSafeAreaRule.id },
        { type: 'messaging', field: 'name' },
        { type: 'messaging', field: 'tagline' },
        { type: 'messaging', field: 'messagingPillars' },
      ],
      render: () => ({ html: renderLandingPage(tokens, THEME, identity, { logoRef: logo.fileRef }) }),
    },
    {
      channel: 'social',
      name: 'Organic social announcement graphic',
      dependsOn: [
        { type: 'token', path: 'semantic.color.surface.default' },
        { type: 'token', path: 'semantic.color.action.primary' },
        { type: 'token', path: 'semantic.typography.heading.2' },
        { type: 'messaging', field: 'name' },
        { type: 'messaging', field: 'tagline' },
      ],
      render: () => ({ svg: renderSocialGraphic(tokens, THEME, identity) }),
    },
    {
      channel: 'display-ad',
      name: 'Programmatic display ad (300x250)',
      dependsOn: [
        { type: 'token', path: 'semantic.color.action.primary' },
        { type: 'token', path: 'semantic.typography.heading.2' },
        { type: 'messaging', field: 'tagline' },
      ],
      render: () => ({ html: renderDisplayAd(tokens, THEME, identity, DISPLAY_AD_OVERRIDE) }),
      overrides: [
        { target: { type: 'token', path: 'semantic.color.surface.default' }, overrideValue: DISPLAY_AD_OVERRIDE['semantic.color.surface.default'], reason: 'Needs a near-black background to read against the ad network’s product-screenshot template; the brand’s default light surface washed out next to it.' },
        { target: { type: 'token', path: 'semantic.color.text.primary' }, overrideValue: DISPLAY_AD_OVERRIDE['semantic.color.text.primary'], reason: 'Follows from the background override above — the default text color doesn’t have enough contrast against the near-black background, so it’s overridden too rather than left to fail a contrast check.' },
      ],
    },
    {
      channel: 'email',
      name: 'Launch announcement email',
      dependsOn: [
        { type: 'token', path: 'semantic.color.surface.default' },
        { type: 'token', path: 'semantic.color.action.primary' },
        { type: 'token', path: 'semantic.typography.body.default' },
        { type: 'messaging', field: 'tagline' },
        { type: 'messaging', field: 'messagingPillars' },
      ],
      render: () => ({ html: renderEmail(tokens, THEME, identity) }),
    },
  ];

  const deliverables = [];
  const revisions = [];
  const overrides = [];

  for (const spec of deliverableSpecs) {
    const deliverable = createDeliverable({
      campaignId: campaign.id,
      channel: spec.channel,
      name: spec.name,
      dependsOn: spec.dependsOn,
    });

    let revision = createDeliverableRevision({
      deliverableId: deliverable.id,
      basedOnBrandVersionId: version.id,
      content: spec.render(),
    });

    if (spec.overrides) {
      const created = spec.overrides.map(o => createIntentionalOverride({
        deliverableRevisionId: revision.id,
        target: o.target,
        overrideValue: o.overrideValue,
        reason: o.reason,
      }));
      overrides.push(...created);
      revision = { ...revision, overrideIds: created.map(o => o.id) };
    }

    const { next: approved } = approveDeliverableRevision(revision, { approvedBy: 'creative-lead' });
    deliverable.revisionIds.push(approved.id);
    deliverable.currentRevisionId = approved.id;

    deliverables.push(deliverable);
    revisions.push(approved);
  }

  campaign.deliverableIds.push(...deliverables.map(d => d.id));
  project.campaignIds.push(campaign.id);

  return { project, campaign, deliverables, revisions, overrides };
}
