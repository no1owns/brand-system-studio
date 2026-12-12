// Phase 0, Step H: builds the fictional brand + campaign fixture, assembles
// the portable context package, and writes it to fixtures/output/package/
// plus a single ZIP archive, so the package can be inspected/opened
// directly — not just asserted against in tests.
//
// Note: exports/landing-page-preview.png is NOT written by this script. It
// needs a real headless browser, and this package has none of its own
// (see the repo's Step F note on why Playwright must run from inside the
// itspatmorgan/design-studio checkout, which pins its own Playwright
// version). Generate it separately with scripts/screenshot-preview.mjs,
// copied into that checkout, the same way Step F's screenshots were taken.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildNordlightBrand } from '../../campaign-fixture/src/brand.js';
import { buildLaunchCampaign } from '../../campaign-fixture/src/campaign.js';
import { buildContextPackage } from '../src/buildContextPackage.js';
import { createZip } from '../../token-engine/src/export/zip.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(here, '..', '..', '..');
const outDir = path.join(here, '..', 'fixtures', 'output', 'package');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.join(outDir, 'deliverables'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'exports'), { recursive: true });

const brandFixture = buildNordlightBrand();
const campaignFixture = buildLaunchCampaign(brandFixture);
const { manifest, files } = buildContextPackage({ ...brandFixture, ...campaignFixture }, { repoRoot });

for (const file of files) {
  const dest = path.join(outDir, file.name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, file.content);
  console.log('wrote', path.relative(repoRoot, dest));
}

// The zip writer (vendored from token-engine) only handles text entries —
// the PNG preview is intentionally left out of the archive; see the header
// comment above and manifest.files for why it's generated separately.
const zipBytes = createZip(files.map((f) => ({ name: f.name, content: f.content })));
const zipPath = path.join(here, '..', 'fixtures', 'output', 'nordlight-context-package.zip');
fs.writeFileSync(zipPath, zipBytes);
console.log('wrote', path.relative(repoRoot, zipPath), `(${zipBytes.length} bytes, ${files.length} text entries; preview PNG not included — see note above)`);

console.log('\nmanifest.files kinds:', manifest.files.map((f) => `${f.name} [${f.kind}]`).join('\n  '));
