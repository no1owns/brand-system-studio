import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { buildNordlightBrand } from '../../campaign-fixture/src/brand.js';
import { buildLaunchCampaign } from '../../campaign-fixture/src/campaign.js';
import { buildContextPackage } from '../src/buildContextPackage.js';
import { createZip } from '../../token-engine/src/export/zip.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
// packages/portability/tests -> repo root is three levels up.
const REPO_ROOT = join(__dirname, '..', '..', '..');

function buildFixture() {
  const brandFixture = buildNordlightBrand();
  const campaignFixture = buildLaunchCampaign(brandFixture);
  return { ...brandFixture, ...campaignFixture };
}

test('manifest lists every file with a kind, and is explicit that nothing is production-ready', () => {
  const { manifest } = buildContextPackage(buildFixture(), { repoRoot: REPO_ROOT });

  assert.equal(manifest.productionReady, false);
  assert.match(manifest.productionReadyNote, /Nothing.*has been validated for production use/);

  const kinds = new Set(manifest.files.map((f) => f.kind));
  for (const expected of ['editable-source', 'rendered', 'preview', 'instructions', 'manifest']) {
    assert.ok(kinds.has(expected), `manifest.files should include a "${expected}"-kind entry`);
  }
  assert.ok(manifest.labels['editable-source'] && manifest.labels.rendered && manifest.labels.preview, 'manifest should define what each kind means');
});

test('tokens.json is a real DTCG export of the live token system, not hand-typed', () => {
  const { files } = buildContextPackage(buildFixture(), { repoRoot: REPO_ROOT });
  const tokensFile = files.find((f) => f.name === 'tokens.json');
  const doc = JSON.parse(tokensFile.content);
  assert.ok(doc.primitive && doc.semantic && doc.component, 'DTCG export should have primitive/semantic/component top-level groups');
  assert.equal(doc.semantic.color.action.primary.$value, '{primitive.color.brand.600}');
});

test('deliverables/display-ad.json preserves the recorded intentional overrides exactly', () => {
  const { files } = buildContextPackage(buildFixture(), { repoRoot: REPO_ROOT });
  const displayAdFile = files.find((f) => f.name === 'deliverables/display-ad.json');
  const manifest = JSON.parse(displayAdFile.content);

  assert.equal(manifest.intentionalOverrides.length, 2);
  const surfaceOverride = manifest.intentionalOverrides.find((o) => o.target.path === 'semantic.color.surface.default');
  assert.equal(surfaceOverride.overrideValue, '#0a0a0a');
  assert.ok(surfaceOverride.reason.length > 0, 'an override must carry a recorded reason, not just a value');
});

test('exports/landing-page.html is a real, self-contained render — not a static mockup', () => {
  const fixtureA = buildFixture();
  const { files: filesA } = buildContextPackage(fixtureA, { repoRoot: REPO_ROOT });
  const htmlA = filesA.find((f) => f.name === 'exports/landing-page.html').content;

  // Self-contained: the logo is inlined as a data: URI, not a relative file path
  // that would break once this file is moved outside the repo.
  assert.match(htmlA, /src="data:image\/svg\+xml;base64,/);
  assert.doesNotMatch(htmlA, /packages\/campaign-fixture\/assets/);

  // Genuinely rendered from live tokens, not a frozen copy: mutate the
  // brand's action color and rebuild the package — the export must change.
  const originalAction = fixtureA.tokens.semanticByTheme.light.color.action.primary;
  assert.equal(originalAction.$value, '{primitive.color.brand.600}');
  const changedTokens = structuredClone(fixtureA.tokens);
  changedTokens.primitive.color.brand['600'].$value = { colorSpace: 'srgb', components: [0.133, 0.133, 0.6], alpha: 1, hex: '#222299' };
  const fixtureB = { ...fixtureA, tokens: changedTokens };

  const { files: filesB } = buildContextPackage(fixtureB, { repoRoot: REPO_ROOT });
  const htmlB = filesB.find((f) => f.name === 'exports/landing-page.html').content;

  assert.notEqual(htmlA, htmlB);
  assert.match(htmlB, /#222299/);
  assert.doesNotMatch(htmlB, /#b64e32/i);
});

test('the full package round-trips through a real ZIP archive', () => {
  const { files } = buildContextPackage(buildFixture(), { repoRoot: REPO_ROOT });
  // exports/landing-page-preview.png is written by scripts/generate.mjs
  // (it needs a browser), not by buildContextPackage itself — zip only the
  // text files this pure function actually produced.
  const zipBytes = createZip(files.map((f) => ({ name: f.name, content: f.content })));

  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  const eocdOffset = zipBytes.length - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054b50, 'EOCD signature not found');
  const entryCount = view.getUint16(eocdOffset + 10, true);
  assert.equal(entryCount, files.length, 'every file should be present in the archive');
});
