// The persistence CONTRACT (1A's own term): the shape any store
// implementation must satisfy, documented here as the single source of
// truth and checked at runtime by assertImplementsContract — so a future
// second implementation (e.g. an in-memory store for tests, or eventually
// a remote one, though Phase 1A explicitly stays local-only) can be
// verified against the same contract this local file-backed one honors,
// without re-deriving it from reading localFileStore.js.
//
// put(entity, { expectedRev }) -> { ok: true, rev } | { ok: false, errors }
//                                | { ok: false, conflict: true, currentRev, expectedRev }
//   Writes an entity at the CURRENT schemaVersion only (callers migrate
//   before writing, the store never silently upgrades on write).
//   expectedRev is the rev you last read (or null for "I believe this
//   doesn't exist yet"); a mismatch is reported as a conflict, never
//   silently overwritten — this is the revision-conflict check.
//
// get(kind, id) -> { ok: true, entity, rev }
//                | { ok: false, notFound: true }
//                | { ok: false, corrupted: true, error }
//   Entities are migrated to the current schemaVersion on read.
//
// list(kind) -> { entities: [...], errors: [{ id, ...failureInfo }] }
//   Never throws on one bad record — a corrupted file is reported in
//   `errors`, every other valid record in the same kind is still returned.
//
// putAssetFile(relPath, bytes) -> { ok: true }
// getAssetFile(relPath) -> { ok: true, bytes } | { ok: false, notFound: true }
//   relPath is validated to stay within the store's assets/ directory —
//   no arbitrary file access, no absolute paths, no ".." traversal.
//
// exportToDirectory(destDir) -> { ok: true, manifest } | { ok: false, errors }
//   Writes every current entity (unwrapped, no rev envelope) plus a
//   manifest.json into destDir — a portable, human-readable snapshot.
//
// importFromDirectory(store, srcDir) -> { ok: true, manifest, imported }
//                                      | { ok: false, errors, importedBeforeFailure? }
//   Validates every entity in the bundle before writing any of them (a
//   bad bundle can't leave the target store half-populated); not a free
//   function implementations redefine, but a module-level helper any
//   store built on get/put can reuse unchanged (see localFileStore.js).

const REQUIRED_METHODS = ['put', 'get', 'list', 'putAssetFile', 'getAssetFile', 'exportToDirectory'];

export function assertImplementsContract(store) {
  const missing = REQUIRED_METHODS.filter(m => typeof store[m] !== 'function');
  if (missing.length > 0) {
    throw new TypeError(`store does not implement the persistence contract — missing: ${missing.join(', ')}`);
  }
  return true;
}
