// Local dev-server route: POST /__studio/brand-foundation/approve. Reads
// the canonical brand data file, runs it through the brand-model lifecycle
// (which never mutates its input — see node/brand-model/lifecycle.js), and
// writes back the result. The route returns the manifest so the app can
// refresh its contribution without a second round trip.
import fs from 'node:fs';
import path from 'node:path';
import type { ModuleServer } from '#studio/module';
import { approveBrandVersion } from './node/brand-model/lifecycle.js';

const DATA_FILE = 'src/modules/brand-foundation/data/brand.json';

export default {
  approve: ({ me, body }) => {
    const approvedBy = typeof (body as { approvedBy?: unknown })?.approvedBy === 'string'
      ? (body as { approvedBy: string }).approvedBy
      : me ?? 'unknown';
    const dataPath = path.resolve(DATA_FILE);
    const { brand, version } = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    if (version.status === 'approved') {
      return { status: 409, body: { error: 'This brand version is already approved; propose a revision instead of approving again.' } };
    }
    const { next, approval } = approveBrandVersion(version, { approvedBy, note: 'Approved from the Brand Foundation module.' });
    fs.writeFileSync(dataPath, JSON.stringify({ brand, version: next }, null, 2) + '\n');
    return { body: { version: next, approval } };
  },
} satisfies ModuleServer;
