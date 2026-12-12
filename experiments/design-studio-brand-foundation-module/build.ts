// Loads this module's canonical brand data file and validates it against
// the brand-model schema on every manifest build, so a hand-edited or
// stale data/brand.json surfaces as a build error instead of silently
// rendering wrong. See node/brand-model/PROVENANCE.md for why the model
// code lives here as a vendored copy rather than an installed dependency.
import fs from 'node:fs';
import path from 'node:path';
import type { ModuleBuild } from '#studio/module';
import { validateBrand, validateBrandVersion } from './node/brand-model/schema.js';
import type { BrandFoundationContribution } from './contribution.ts';

const DATA_FILE = 'src/modules/brand-foundation/data/brand.json';

export default {
  watch: ['src/modules/brand-foundation/data'],
  manifest({ root, out }) {
    const file = path.join(root, DATA_FILE);
    if (!fs.existsSync(file)) {
      return { data: { brand: null, version: null, validationErrors: [] } satisfies BrandFoundationContribution, errors: 0 };
    }
    const { brand, version } = JSON.parse(fs.readFileSync(file, 'utf8'));
    const validationErrors = [...validateBrand(brand).errors, ...validateBrandVersion(version).errors];
    for (const message of validationErrors) out.error(`[brand-foundation] ${DATA_FILE}: ${message}`);
    return { data: { brand, version, validationErrors } satisfies BrandFoundationContribution, errors: validationErrors.length };
  },
  // Deliberately no sourceFiles(): that declaration adds the file to the
  // Documentation module's global editable-source list (see
  // src/platform/node/build/files/source.js's documentationSources), and
  // src/platform/node/lib/source-permissions.test.js hardcodes an exact
  // file list for this repo that declaring sourceFiles() here broke
  // (see the brand-system-studio repo's docs/VALIDATION.md, Step E, for
  // the full account). This module edits data/brand.json through its own
  // page and server route, not the generic documentation source editor,
  // so it doesn't need that global declaration.
} satisfies ModuleBuild;
