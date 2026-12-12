// Phase 0, Step H: assemble one portable, self-describing brand+campaign
// "context package" out of the canonical records produced by brand-model
// and token-engine — not a bespoke export format invented just for this
// package. Every file in here is either the canonical record itself
// (serialized), or a real render of it (see renderAdapters.js) — nothing
// here is hand-typed placeholder content.
//
// Every file is labeled with one of four kinds, matching the brief's own
// vocabulary:
//   - "editable-source": the canonical record itself (JSON), round-trippable
//     back into brand-model/token-engine. This is what a real system would
//     let you edit.
//   - "rendered": real, channel-appropriate output generated FROM the
//     editable source by calling the actual render adapters — not a mockup.
//   - "preview": a human-review-only artifact (a screenshot) of a rendered
//     file. Not a deliverable, not meant to be shipped.
//   - "instructions": agent/human-readable guidance for consuming the
//     package, not brand data itself.
// Nothing in this package is labeled "production-ready" — see manifest.json's
// own `productionReady: false` field and its note.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { exportThemeTokens } from '../../token-engine/src/export/dtcgExport.js';
import { buildThemedCSS } from '../../token-engine/src/export/cssExport.js';
import { renderDeliverable } from '../../campaign-fixture/src/renderAdapters.js';

const PACKAGE_SCHEMA_VERSION = 1;

// Only used for the one fictional logo asset, to inline it into the
// self-contained export below — this package has no other binary assets.
function inlineSvgAsDataUri(fileRef, repoRoot) {
  const svg = readFileSync(join(repoRoot, fileRef), 'utf8');
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}

function assetManifestEntry(asset) {
  return { id: asset.id, name: asset.name, kind: asset.kind, fileRef: asset.fileRef, tags: asset.tags, schemaVersion: asset.schemaVersion };
}

function ruleManifestEntry(rule) {
  return { id: rule.id, description: rule.description, severity: rule.severity, appliesTo: rule.appliesTo, schemaVersion: rule.schemaVersion };
}

function deliverableManifest(deliverable, revision, overridesForRevision) {
  return {
    kind: 'editable-source',
    deliverable: { id: deliverable.id, channel: deliverable.channel, name: deliverable.name, dependsOn: deliverable.dependsOn, currentRevisionId: deliverable.currentRevisionId },
    currentRevision: { id: revision.id, status: revision.status, basedOnBrandVersionId: revision.basedOnBrandVersionId, createdAt: revision.createdAt, overrideIds: revision.overrideIds ?? [] },
    intentionalOverrides: overridesForRevision.map((o) => ({ id: o.id, target: o.target, overrideValue: o.overrideValue, reason: o.reason })),
  };
}

/** fixture: the combined output of campaign-fixture's buildNordlightBrand()
 * + buildLaunchCampaign(), i.e. { brand, version, identity, tokens, logo,
 * rules, paidSocialSystem, project, campaign, deliverables, revisions,
 * overrides }. repoRoot: absolute path to the repo root, needed only to
 * resolve the one asset file for inlining into the HTML export. */
export function buildContextPackage(fixture, { repoRoot, defaultTheme = 'light' } = {}) {
  const { brand, version, identity, tokens, logo, rules, project, campaign, deliverables, revisions, overrides } = fixture;

  const dtcg = exportThemeTokens(tokens, defaultTheme);
  const css = buildThemedCSS(tokens);

  const assetsManifest = [assetManifestEntry(logo)];
  const rulesManifest = rules.map(ruleManifestEntry);

  const campaignBrief = {
    project: { id: project.id, name: project.name },
    campaign: { id: campaign.id, name: campaign.name, brief: campaign.brief, brandVersionId: campaign.brandVersionId },
    deliverableSummary: deliverables.map((d) => ({ id: d.id, channel: d.channel, name: d.name, currentRevisionId: d.currentRevisionId })),
  };

  const deliverableFiles = deliverables.map((d) => {
    const revision = revisions.find((r) => r.id === d.currentRevisionId);
    const overridesForRevision = overrides.filter((o) => (revision.overrideIds ?? []).includes(o.id));
    return {
      name: `deliverables/${d.channel}.json`,
      kind: 'editable-source',
      content: JSON.stringify(deliverableManifest(d, revision, overridesForRevision), null, 2),
    };
  });

  // The one real channel-appropriate export: the landing page, rendered
  // from the live tokens via the same renderDeliverable() dispatcher Step G
  // uses, then made genuinely self-contained (no relative file reference to
  // break when opened from a different directory — unlike campaign-fixture's
  // own preview script, which only patches that one path for its own output
  // directory). The logo is inlined as a base64 data: URI so this file is
  // portable on its own, with nothing else to carry alongside it.
  const landingPageDeliverable = deliverables.find((d) => d.channel === 'landing-page');
  const logoDataUri = repoRoot ? inlineSvgAsDataUri(logo.fileRef, repoRoot) : logo.fileRef;
  const { html: landingPageHtml } = renderDeliverable('landing-page', tokens, defaultTheme, identity, { logoRef: logoDataUri });

  const manifestFiles = [
    { name: 'manifest.json', kind: 'manifest' },
    { name: 'identity.json', kind: 'editable-source' },
    { name: 'tokens.json', kind: 'editable-source' },
    { name: 'tokens.css', kind: 'rendered' },
    { name: 'rules.json', kind: 'editable-source' },
    { name: 'assets-manifest.json', kind: 'editable-source' },
    { name: 'campaign-brief.json', kind: 'editable-source' },
    ...deliverableFiles.map((f) => ({ name: f.name, kind: f.kind })),
    { name: 'exports/landing-page.html', kind: 'rendered' },
    { name: 'exports/landing-page-preview.png', kind: 'preview' },
    { name: 'AGENTS.md', kind: 'instructions' },
    { name: 'README.md', kind: 'instructions' },
  ];

  const manifest = {
    schemaVersion: PACKAGE_SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    brand: { id: brand.id, name: identity.name, currentVersionId: brand.currentVersionId, versionSchemaVersion: version.schemaVersion },
    dependencyVersions: {
      'brand-model schemaVersion': version.schemaVersion,
      'token-engine package': '0.1.0',
      'campaign-fixture package': '0.1.0',
      'portability package': '0.1.0',
    },
    productionReady: false,
    productionReadyNote:
      'Nothing in this package has been validated for production use (no accessibility audit beyond a single contrast check in DESIGN.md-equivalent guidance, no cross-client email testing, no real brand assets). Treat every file as a feasibility artifact.',
    labels: {
      'editable-source': 'The canonical record itself, serialized. Round-trips back into brand-model/token-engine. This is what you would actually edit.',
      rendered: 'Real output generated from editable source by calling the actual render adapters used in the live system — not a mockup or hand-typed markup.',
      preview: 'A screenshot of a rendered file, for human review only. Not a deliverable, not meant to be shipped or embedded anywhere.',
      instructions: 'Guidance for consuming this package (human- or agent-readable). Not brand data.',
      manifest: 'This file itself — the package\'s own structure, machine-readable.',
    },
    files: manifestFiles,
  };

  const files = [
    { name: 'manifest.json', content: JSON.stringify(manifest, null, 2) },
    { name: 'identity.json', content: JSON.stringify(identity, null, 2) },
    { name: 'tokens.json', content: JSON.stringify(dtcg, null, 2) },
    { name: 'tokens.css', content: css },
    { name: 'rules.json', content: JSON.stringify(rulesManifest, null, 2) },
    { name: 'assets-manifest.json', content: JSON.stringify(assetsManifest, null, 2) },
    { name: 'campaign-brief.json', content: JSON.stringify(campaignBrief, null, 2) },
    ...deliverableFiles,
    { name: 'exports/landing-page.html', content: landingPageHtml },
    { name: 'AGENTS.md', content: generateAgentInstructions(manifest) },
    { name: 'README.md', content: generateReadme(manifest) },
  ];

  return { manifest, files, landingPageDeliverable };
}

function generateAgentInstructions(manifest) {
  return `# Agent instructions — ${manifest.brand.name} context package

This package was generated by Brand System Studio (Phase 0 feasibility check) on ${manifest.generatedAt}.

## Read manifest.json first

It lists every file in this package with a \`kind\`: \`editable-source\`, \`rendered\`, \`preview\`,
\`instructions\`, or \`manifest\`. Treat \`editable-source\` files as the ground truth; \`rendered\`
files are a point-in-time output of them and will go stale if the source changes without
re-rendering.

## productionReady is false

Check \`manifest.json\`'s \`productionReady\` field before using anything here outside a review
context. It is \`false\` in every package this tool generates so far — nothing has been validated
for production distribution (see \`productionReadyNote\`).

## If you are an agent asked to produce a new deliverable for this brand

1. Read \`identity.json\` for voice/tagline/messaging pillars.
2. Read \`tokens.json\` (DTCG format) for the resolved design tokens — prefer semantic token
   names (e.g. \`semantic.color.action.primary\`) over primitives.
3. Read \`rules.json\` for mandatory/recommended/preference constraints before producing anything
   — a \`mandatory\` rule must not be violated; a \`recommended\`/\`preference\` rule may be overridden
   with a recorded reason (see any \`deliverables/*.json\`'s \`intentionalOverrides\` for the pattern).
4. Read \`campaign-brief.json\` for the campaign this deliverable belongs to.
5. Do not invent a new token value or override a rule silently — if a channel's constraints
   genuinely conflict with a rule, record it as an intentional override with a reason, the same
   way \`deliverables/display-ad.json\` does.
`;
}

function generateReadme(manifest) {
  return `# ${manifest.brand.name} — portable brand + campaign context package

Phase 0, Step H demonstration: a self-describing package of one fictional brand's canonical
data plus one campaign's deliverables, exported in a form that doesn't depend on this repo's
code to be read, understood, or acted on.

## What's in here

See \`manifest.json\`'s \`files\` array for the authoritative list; in short:

- **Editable source** (\`identity.json\`, \`tokens.json\`, \`rules.json\`, \`assets-manifest.json\`,
  \`campaign-brief.json\`, \`deliverables/*.json\`) — the canonical records themselves.
- **Rendered** (\`tokens.css\`, \`exports/landing-page.html\`) — real output generated from the
  editable source, not a mockup.
- **Preview** (\`exports/landing-page-preview.png\`) — a screenshot for human review only.
- **Instructions** (this file, \`AGENTS.md\`) — how to read the rest.

## Not production-ready

See \`manifest.json\`'s \`productionReady\` / \`productionReadyNote\` fields. This package has not
been validated for accessibility, cross-client rendering, or any production distribution path.
`;
}

export { PACKAGE_SCHEMA_VERSION };
