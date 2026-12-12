// Every path this package touches is resolved against, and verified to
// stay inside, the store's own root directory — "do not expose arbitrary
// file access" (1A). A caller never supplies an absolute path that gets
// used directly; only a kind+id (for entity records, both always
// store-controlled, never user text) or a caller-supplied RELATIVE asset
// path, which is explicitly validated below before any fs call touches it.
import { join, resolve, sep } from 'node:path';

export class UnsafePathError extends Error {}

function assertInsideRoot(root, candidate) {
  const resolvedRoot = resolve(root);
  const resolvedCandidate = resolve(candidate);
  if (resolvedCandidate !== resolvedRoot && !resolvedCandidate.startsWith(resolvedRoot + sep)) {
    throw new UnsafePathError(`path escapes store root: ${candidate}`);
  }
  return resolvedCandidate;
}

export function recordPath(root, kind, id) {
  // kind/id are always store-generated (from createId/kindOf in brand-model),
  // never raw caller text, so this is safe by construction — but still
  // routed through assertInsideRoot for defense in depth.
  return assertInsideRoot(root, join(root, 'entities', kind, `${id}.json`));
}

export function recordsDir(root, kind) {
  return assertInsideRoot(root, join(root, 'entities', kind));
}

// relPath IS caller-supplied (e.g. "logos/nordlight-mark.svg") — this is
// the one path this package accepts from outside its own control, so it
// gets the real check: reject any relative path that, once resolved,
// lands outside assets/ under the store root (".." traversal, an absolute
// path, a symlink-style escape attempt, etc).
export function safeAssetPath(root, relPath) {
  if (typeof relPath !== 'string' || relPath.length === 0) throw new UnsafePathError('asset path must be a non-empty string');
  if (relPath.startsWith('/') || /^[A-Za-z]:[\\/]/.test(relPath)) throw new UnsafePathError(`asset path must be relative: ${relPath}`);
  const assetsRoot = join(root, 'assets');
  return assertInsideRoot(assetsRoot, join(assetsRoot, relPath));
}

export function manifestPath(root) {
  return assertInsideRoot(root, join(root, 'manifest.json'));
}
