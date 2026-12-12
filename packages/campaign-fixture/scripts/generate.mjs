// Builds the fixture brand + campaign and writes the rendered deliverables
// and the full entity set to fixtures/output/, so they can be opened
// directly (not just asserted against in tests).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildNordlightBrand } from '../src/brand.js';
import { buildLaunchCampaign } from '../src/campaign.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'fixtures', 'output');
fs.mkdirSync(outDir, { recursive: true });

const brandResult = buildNordlightBrand();
const campaignResult = buildLaunchCampaign(brandResult);

// Preview convenience only: the landing page's rendered HTML references the
// logo by its canonical repo-relative path (brandResult.logo.fileRef), which
// is correct for the canonical model but won't resolve if this HTML file is
// opened directly from disk. Copying the asset alongside the output here is
// NOT what a real export does (Step H's export adapter rewrites/copies
// assets properly) — it only makes this fixture's own output directory
// openable as a quick local preview.
const repoRoot = path.join(here, '..', '..', '..');
fs.copyFileSync(path.join(repoRoot, brandResult.logo.fileRef), path.join(outDir, path.basename(brandResult.logo.fileRef)));

for (const revision of campaignResult.revisions) {
  const deliverable = campaignResult.deliverables.find(d => d.id === revision.deliverableId);
  const ext = revision.content.html ? 'html' : 'svg';
  // Preview-only path rewrite (see the comment above): the stored revision
  // content keeps the canonical repo-relative asset reference; only this
  // on-disk preview copy points at the file sitting next to it instead.
  const body = (revision.content.html ?? revision.content.svg).replaceAll(brandResult.logo.fileRef, path.basename(brandResult.logo.fileRef));
  const file = path.join(outDir, `${deliverable.channel}.${ext}`);
  fs.writeFileSync(file, body);
  console.log('wrote', path.relative(repoRoot, file));
}

const entities = {
  brand: brandResult.brand,
  version: brandResult.version,
  rules: brandResult.rules,
  logo: brandResult.logo,
  paidSocialSystem: brandResult.paidSocialSystem,
  project: campaignResult.project,
  campaign: campaignResult.campaign,
  deliverables: campaignResult.deliverables,
  revisions: campaignResult.revisions,
  overrides: campaignResult.overrides,
};
const entitiesFile = path.join(outDir, 'campaign.json');
fs.writeFileSync(entitiesFile, JSON.stringify(entities, null, 2) + '\n');
console.log('wrote', path.relative(repoRoot, entitiesFile));
