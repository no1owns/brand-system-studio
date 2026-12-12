import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createBrand, SCHEMA_VERSION } from '@brand-system-studio/brand-model';
import { createLocalFileStore, importFromDirectory, assertImplementsContract, safeAssetPath, UnsafePathError } from '../src/index.js';

function freshDir() {
  return mkdtempSync(join(tmpdir(), 'bss-persistence-'));
}

test('a store implements the documented contract', () => {
  const store = createLocalFileStore(freshDir());
  assert.ok(assertImplementsContract(store));
  assert.throws(() => assertImplementsContract({}), TypeError);
});

test('put/get/list round-trip a real brand-model entity', () => {
  const store = createLocalFileStore(freshDir());
  const brand = createBrand({ name: 'Round Trip Co' });

  const putResult = store.put(brand, { expectedRev: null });
  assert.equal(putResult.ok, true);
  assert.equal(putResult.rev, 1);

  const getResult = store.get('brand', brand.id);
  assert.equal(getResult.ok, true);
  assert.deepEqual(getResult.entity, brand);
  assert.equal(getResult.rev, 1);

  const listResult = store.list('brand');
  assert.equal(listResult.entities.length, 1);
  assert.deepEqual(listResult.entities[0], brand);
  assert.deepEqual(listResult.errors, []);
});

test('put rejects a structurally invalid entity, without writing anything', () => {
  const store = createLocalFileStore(freshDir());
  const broken = { id: 'brand_not-a-real-uuid', schemaVersion: SCHEMA_VERSION, createdAt: 'not-a-date' };

  const result = store.put(broken, { expectedRev: null });
  assert.equal(result.ok, false);
  assert.ok(result.errors.length > 0);
  assert.deepEqual(store.list('brand').entities, []);
});

test('put rejects an entity stamped with a stale schemaVersion — callers must migrate before writing', () => {
  const store = createLocalFileStore(freshDir());
  const stale = { ...createBrand({ name: 'Stale Co' }), schemaVersion: '0.1.0' };

  const result = store.put(stale, { expectedRev: null });
  assert.equal(result.ok, false);
  assert.match(result.errors[0], /requires schemaVersion/);
});

test('a conflicting write (stale expectedRev) is rejected, not silently overwritten', () => {
  const store = createLocalFileStore(freshDir());
  const brand = createBrand({ name: 'Conflict Co' });
  store.put(brand, { expectedRev: null });

  // A second writer who also believes this id doesn't exist yet collides with the first.
  const conflicting = store.put(brand, { expectedRev: null });
  assert.equal(conflicting.ok, false);
  assert.equal(conflicting.conflict, true);
  assert.equal(conflicting.currentRev, 1);

  // The correct expectedRev (what get() actually reports) succeeds and advances the rev.
  const renamed = { ...brand, name: 'Conflict Co, Renamed' };
  const success = store.put(renamed, { expectedRev: 1 });
  assert.equal(success.ok, true);
  assert.equal(success.rev, 2);
  assert.equal(store.get('brand', brand.id).entity.name, 'Conflict Co, Renamed');
});

test('a stray leftover .tmp-* file in the records directory is never surfaced by list()', () => {
  const root = freshDir();
  const store = createLocalFileStore(root);
  const brand = createBrand({ name: 'Real Record Co' });
  store.put(brand, { expectedRev: null });

  const dir = join(root, 'entities', 'brand');
  writeFileSync(join(dir, '.tmp-leftover-from-a-crashed-write'), '{not even valid json');

  const result = store.list('brand');
  assert.equal(result.entities.length, 1, 'the stray tmp file must not be treated as a record');
  assert.deepEqual(result.errors, []);
});

test('a record written under an older schemaVersion is migrated on read', () => {
  const root = freshDir();
  const store = createLocalFileStore(root);
  const brand = createBrand({ name: 'Legacy Co' });
  const legacyEntity = { ...brand, schemaVersion: '0.1.0' };
  // Written directly to disk in the store's own record envelope, bypassing
  // put() (which refuses stale-schema writes on purpose) — this simulates
  // data written by an earlier version of this package, before the 0.2.0
  // bump, which is exactly the real migration this repo went through.
  const dir = join(root, 'entities', 'brand');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${brand.id}.json`), JSON.stringify({ rev: 1, kind: 'brand', id: brand.id, entity: legacyEntity }, null, 2));

  const result = store.get('brand', brand.id);
  assert.equal(result.ok, true);
  assert.equal(result.entity.schemaVersion, SCHEMA_VERSION);
  assert.equal(result.entity.name, 'Legacy Co');
});

test('safeAssetPath rejects traversal and absolute paths, and accepts a real relative path', () => {
  const root = freshDir();
  assert.throws(() => safeAssetPath(root, '../../../etc/passwd'), UnsafePathError);
  assert.throws(() => safeAssetPath(root, '/etc/passwd'), UnsafePathError);
  assert.throws(() => safeAssetPath(root, ''), UnsafePathError);
  assert.doesNotThrow(() => safeAssetPath(root, 'logos/mark.svg'));
});

test('putAssetFile/getAssetFile round-trip real bytes, and reject a traversal attempt', () => {
  const store = createLocalFileStore(freshDir());
  const bytes = Buffer.from('<svg>a fictional placeholder logo</svg>');

  const putResult = store.putAssetFile('logos/mark.svg', bytes);
  assert.equal(putResult.ok, true);

  const getResult = store.getAssetFile('logos/mark.svg');
  assert.equal(getResult.ok, true);
  assert.deepEqual(getResult.bytes, bytes);

  assert.throws(() => store.putAssetFile('../../outside-the-store.svg', bytes), UnsafePathError);
  assert.equal(store.getAssetFile('does/not/exist.svg').notFound, true);
});

test('list() survives one corrupted record: reports it in errors, still returns every other valid record', () => {
  const root = freshDir();
  const store = createLocalFileStore(root);
  const good1 = createBrand({ name: 'Good One' });
  const good2 = createBrand({ name: 'Good Two' });
  store.put(good1, { expectedRev: null });
  store.put(good2, { expectedRev: null });

  // Simulate disk corruption / a process killed mid-write that somehow
  // still left a final (non-tmp) file behind with garbage content.
  const corruptedId = good1.id;
  writeFileSync(join(root, 'entities', 'brand', `${corruptedId}.json`), '{ this is not valid json');

  const getResult = store.get('brand', corruptedId);
  assert.equal(getResult.ok, false);
  assert.equal(getResult.corrupted, true);

  const listResult = store.list('brand');
  assert.equal(listResult.entities.length, 1, 'the one uncorrupted record must still come back');
  assert.equal(listResult.entities[0].id, good2.id);
  assert.equal(listResult.errors.length, 1);
  assert.equal(listResult.errors[0].id, corruptedId);
});

test('exportToDirectory then importFromDirectory round-trips every entity into a fresh store', () => {
  const sourceRoot = freshDir();
  const source = createLocalFileStore(sourceRoot);
  const brandA = createBrand({ name: 'Export Co A' });
  const brandB = createBrand({ name: 'Export Co B' });
  source.put(brandA, { expectedRev: null });
  source.put(brandB, { expectedRev: null });

  const exportDir = freshDir();
  const exportResult = source.exportToDirectory(exportDir);
  assert.equal(exportResult.ok, true);
  assert.equal(exportResult.manifest.counts.brand, 2);

  const targetRoot = freshDir();
  const target = createLocalFileStore(targetRoot);
  const importResult = importFromDirectory(target, exportDir);
  assert.equal(importResult.ok, true);
  assert.equal(importResult.imported, 2);

  const targetList = target.list('brand');
  assert.equal(targetList.entities.length, 2);
  assert.deepEqual(new Set(targetList.entities.map(e => e.name)), new Set(['Export Co A', 'Export Co B']));
});

test('importFromDirectory validates the whole bundle before writing anything — a bad entity leaves the target store untouched', () => {
  const sourceRoot = freshDir();
  const source = createLocalFileStore(sourceRoot);
  source.put(createBrand({ name: 'Will Not Make It' }), { expectedRev: null });

  const exportDir = freshDir();
  source.exportToDirectory(exportDir);

  // Corrupt the exported entity file so it's no longer valid JSON.
  const files = readdirSync(join(exportDir, 'entities', 'brand'));
  writeFileSync(join(exportDir, 'entities', 'brand', files[0]), 'not json at all');

  const targetRoot = freshDir();
  const target = createLocalFileStore(targetRoot);
  const importResult = importFromDirectory(target, exportDir);

  assert.equal(importResult.ok, false);
  assert.deepEqual(target.list('brand').entities, [], 'nothing from the bad bundle should have been written');
});
