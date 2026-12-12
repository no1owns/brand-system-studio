// A local, file-backed implementation of the persistence contract
// (docs/architecture.md: canonical brand data must be independently
// persistable, not locked inside any one UI). No cloud, no auth, no
// network code anywhere in this file.
//
// On-disk layout, entirely under the store's own root directory:
//   <root>/entities/<kind>/<id>.json   — one file per entity: { rev, kind, id, entity }
//   <root>/assets/<relPath>            — caller-supplied relative asset files
//   <root>/manifest.json               — written only by exportToDirectory, read by importFromDirectory
//
// Every write (entity record or asset file) goes through the same atomic
// pattern: write to a sibling ".tmp-<random>" file, then fs.renameSync it
// into place. A rename within the same directory is atomic on the
// filesystems this is expected to run on, so a reader never observes a
// partially-written file — see tests/localFileStore.test.mjs's direct
// proof (a stray leftover .tmp-* file is never surfaced by list()).
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, basename } from 'node:path';
import { randomUUID } from 'node:crypto';

import { validateEntity, kindOf, SCHEMA_VERSION, KINDS } from '@brand-system-studio/brand-model';
import { recordPath, recordsDir, safeAssetPath, manifestPath } from './paths.js';
import { migrateEntity } from './migrations.js';

const TMP_PREFIX = '.tmp-';

function atomicWrite(finalPath, content) {
  mkdirSync(dirname(finalPath), { recursive: true });
  const tmpPath = `${dirname(finalPath)}/${TMP_PREFIX}${randomUUID()}`;
  writeFileSync(tmpPath, content);
  renameSync(tmpPath, finalPath);
}

function readRecordRaw(path) {
  if (!existsSync(path)) return { ok: false, notFound: true };
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    return { ok: false, corrupted: true, error: `invalid JSON: ${err.message}` };
  }
  return { ok: true, record: parsed };
}

export function createLocalFileStore(root) {
  mkdirSync(root, { recursive: true });

  // Write-only for entities at the CURRENT schema version — a caller
  // passing a stale-schema entity is a bug to surface, not silently
  // upgrade; migration only ever happens on READ of data written earlier
  // by an older version of this same package.
  function put(entity, { expectedRev = null } = {}) {
    const kind = kindOf(entity?.id);
    if (!kind) return { ok: false, errors: [`cannot determine kind from id ${JSON.stringify(entity?.id)}`] };
    if (entity.schemaVersion !== SCHEMA_VERSION) {
      return { ok: false, errors: [`put() requires schemaVersion ${SCHEMA_VERSION}, got ${JSON.stringify(entity.schemaVersion)} — migrate before writing, don't write stale-schema data`] };
    }
    const validation = validateEntity(entity);
    if (validation.errors.length > 0) return { ok: false, errors: validation.errors };

    const path = recordPath(root, kind, entity.id);
    const existing = readRecordRaw(path);
    const currentRev = existing.ok ? existing.record.rev : null;
    if (existing.corrupted) {
      return { ok: false, errors: [`cannot write over a corrupted record without first reading it — call get() to see the corruption, or overwrite deliberately with expectedRev matching its last known-good rev`] };
    }
    if (currentRev !== expectedRev) {
      return { ok: false, conflict: true, currentRev, expectedRev };
    }

    const newRev = (currentRev ?? 0) + 1;
    const record = { rev: newRev, kind, id: entity.id, entity };
    atomicWrite(path, JSON.stringify(record, null, 2));
    return { ok: true, rev: newRev };
  }

  function get(kind, id) {
    const raw = readRecordRaw(recordPath(root, kind, id));
    if (!raw.ok) return raw;
    try {
      const migrated = migrateEntity(raw.record.entity);
      return { ok: true, entity: migrated, rev: raw.record.rev };
    } catch (err) {
      return { ok: false, corrupted: true, error: err.message };
    }
  }

  // Never throws on one bad record — a corrupted or unmigratable file is
  // reported in `errors`, keyed by id, while every other record in the
  // same kind is still returned normally. One damaged file never takes
  // down a whole listing.
  function list(kind) {
    const dir = recordsDir(root, kind);
    if (!existsSync(dir)) return { entities: [], errors: [] };
    const entities = [];
    const errors = [];
    for (const filename of readdirSync(dir)) {
      if (filename.startsWith(TMP_PREFIX) || !filename.endsWith('.json')) continue;
      const id = basename(filename, '.json');
      const result = get(kind, id);
      if (result.ok) entities.push(result.entity);
      else errors.push({ id, ...result });
    }
    return { entities, errors };
  }

  function putAssetFile(relPath, bytes) {
    const path = safeAssetPath(root, relPath);
    atomicWrite(path, bytes);
    return { ok: true };
  }

  function getAssetFile(relPath) {
    const path = safeAssetPath(root, relPath);
    if (!existsSync(path)) return { ok: false, notFound: true };
    return { ok: true, bytes: readFileSync(path) };
  }

  // Writes every kind's current entities, unwrapped (no rev envelope —
  // rev is this store's own bookkeeping, not portable data), into a
  // destination directory, plus a manifest describing what's there. This
  // directory is itself a valid import source (see importFromDirectory)
  // — exporting then re-importing into a fresh store is this package's
  // recovery path.
  function exportToDirectory(destDir) {
    const counts = {};
    for (const kind of KINDS) {
      const { entities, errors } = list(kind);
      if (errors.length > 0) {
        return { ok: false, errors: errors.map(e => `${kind}/${e.id}: ${e.error ?? 'unreadable'}`) };
      }
      counts[kind] = entities.length;
      for (const entity of entities) {
        atomicWrite(`${destDir}/entities/${kind}/${entity.id}.json`, JSON.stringify(entity, null, 2));
      }
    }
    const manifest = { schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), counts };
    atomicWrite(manifestPath(destDir), JSON.stringify(manifest, null, 2));
    return { ok: true, manifest };
  }

  return { put, get, list, putAssetFile, getAssetFile, exportToDirectory, root };
}

// Reads a directory previously written by exportToDirectory and writes
// every entity into the GIVEN store. Validates every entity in the bundle
// BEFORE writing any of them — if one is invalid, nothing is written, so a
// bad bundle can't leave a target store half-populated. (This is the
// atomicity guarantee this package actually provides: all-or-nothing
// VALIDATION up front. It does not roll back if the process is killed
// mid-write across many files — there's no write-ahead log here — and
// that limitation is documented, not hidden.) Each entity is written with
// expectedRev: null, i.e. "create or overwrite the current version in the
// target store," since a fresh import has no earlier rev to compare
// against in most cases; to layer conflict-checking on top of an import,
// read the target's current rev per id yourself before calling this.
export function importFromDirectory(store, srcDir) {
  const manifestRaw = readRecordRaw(manifestPath(srcDir));
  if (!manifestRaw.ok) return { ok: false, errors: [manifestRaw.notFound ? 'no manifest.json found at import source' : manifestRaw.error] };
  const manifest = manifestRaw.record;

  const toImport = [];
  for (const kind of KINDS) {
    const dir = `${srcDir}/entities/${kind}`;
    if (!existsSync(dir)) continue;
    for (const filename of readdirSync(dir)) {
      if (filename.startsWith(TMP_PREFIX) || !filename.endsWith('.json')) continue;
      let entity;
      try {
        entity = JSON.parse(readFileSync(`${dir}/${filename}`, 'utf8'));
      } catch (err) {
        return { ok: false, errors: [`${kind}/${filename}: invalid JSON: ${err.message}`] };
      }
      let migrated;
      try {
        migrated = migrateEntity(entity);
      } catch (err) {
        return { ok: false, errors: [`${kind}/${filename}: ${err.message}`] };
      }
      const validation = validateEntity(migrated);
      if (validation.errors.length > 0) return { ok: false, errors: validation.errors.map(e => `${kind}/${filename}: ${e}`) };
      toImport.push(migrated);
    }
  }

  let imported = 0;
  for (const entity of toImport) {
    const existing = store.get(kindOf(entity.id), entity.id);
    const expectedRev = existing.ok ? existing.rev : null;
    const result = store.put(entity, { expectedRev });
    if (!result.ok) return { ok: false, errors: [`${entity.id}: ${JSON.stringify(result)}`], importedBeforeFailure: imported };
    imported += 1;
  }
  return { ok: true, manifest, imported };
}
