import { randomUUID } from 'node:crypto';

// Stable identifiers: "<kind>_<uuid>", so an id's own text says what it names
// without needing to look it up. Kinds are the entity names below, lowercased.
export const KINDS = [
  'brand', 'brandversion', 'asset', 'brandrule', 'applicationsystem',
  'project', 'campaign', 'deliverable', 'deliverablerevision',
  'approval', 'override',
];

const ID_RE = new RegExp(`^(${KINDS.join('|')})_[0-9a-f-]{36}$`);

export function createId(kind) {
  if (!KINDS.includes(kind)) throw new Error(`createId: unknown kind "${kind}"`);
  return `${kind}_${randomUUID()}`;
}

export function kindOf(id) {
  const m = typeof id === 'string' && id.match(ID_RE);
  return m ? m[1] : null;
}

export function isValidId(id, kind) {
  if (typeof id !== 'string') return false;
  return kind ? id.startsWith(`${kind}_`) && ID_RE.test(id) : ID_RE.test(id);
}
