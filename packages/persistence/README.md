# @brand-system-studio/persistence

Phase 1A — a persistence contract and a local, file-backed implementation for canonical
`brand-model` entities. No cloud, no auth, no network code anywhere in this package.

## The contract

See `src/contract.js` for the full documented shape; `assertImplementsContract(store)`
checks an implementation has every required method. This package ships one
implementation, `createLocalFileStore(root)`, but the contract exists so a different
implementation (in-memory for fast tests, or a real remote one in a later phase) can be
verified against the same shape without re-deriving it from reading this one's source.

## What `createLocalFileStore` actually guarantees

- **Atomic writes.** Every write — an entity record or an asset file — goes to a sibling
  `.tmp-<uuid>` file first, then `fs.renameSync` into place. A reader never observes a
  partially-written file. Proven directly: a test leaves a stray, genuinely invalid
  `.tmp-*` file in a records directory and confirms `list()` never surfaces it.
- **Revision conflict checks.** `put(entity, { expectedRev })` compares `expectedRev`
  against what's actually on disk; a mismatch is reported as `{ ok: false, conflict: true,
  currentRev }`, never silently overwritten. This is plain optimistic concurrency — no
  locking, which matches a local, single-process store's actual needs.
- **Schema validation and migration.** `put()` only accepts entities at the *current*
  `brand-model` `SCHEMA_VERSION` — a stale-schema write is rejected as a caller bug, not
  silently upgraded. `get()`/`list()` migrate a record written under an older version on
  the way out (`src/migrations.js`), proven against the real `0.1.0 → 0.2.0` migration
  this repo went through in Phase 1A (see `docs/DECISIONS.md` D12), not a synthetic one.
- **Safe relative asset paths.** `putAssetFile`/`getAssetFile` take a caller-supplied
  relative path, validated (`src/paths.js`) to stay inside the store's own `assets/`
  directory — no absolute paths, no `../` traversal. This is the one place this package
  accepts a path from outside its own control, and it's the one place with a dedicated
  rejection test.
- **Export / import.** `exportToDirectory(destDir)` writes every current entity (plus a
  `manifest.json`) as plain, human-readable JSON; `importFromDirectory(store, srcDir)`
  validates every entity in the bundle *before* writing any of them, so a corrupted or
  invalid bundle can't leave the target store half-populated. (This is the atomicity this
  package actually provides — up-front validation, not a write-ahead log; a process killed
  mid-import across many files isn't rolled back, and that limit is documented, not
  hidden.)
- **Partial-corruption recovery.** `list(kind)` never throws because of one bad file — a
  corrupted or unmigratable record is reported in a separate `errors` array, keyed by id,
  while every other valid record in the same kind still comes back normally.
- **No arbitrary file access.** Entity record paths are always built from a store-generated
  `kind`/`id` (never raw caller text); the one caller-supplied path (an asset's relative
  path) is the one that gets validated. Nothing in this package calls `fs.*Sync` with a
  caller-supplied absolute path.

## Running it

```sh
node --test tests/*.test.mjs   # 12/12 tests
```

Depends on `@brand-system-studio/brand-model` for `validateEntity`, `kindOf`, `KINDS`, and
`SCHEMA_VERSION` — the contract is built entirely on the canonical model's own existing
validation, not a parallel one.

## Known gaps

- Single-process only — no file locking, so two processes writing to the same store root
  concurrently could race (the `expectedRev` check protects against a stale *logical*
  write, not a true filesystem-level race between two writers). Not a concern for Phase
  1A's local, single-session usage; would need real locking (or a different storage
  backend) before any multi-process or multi-user scenario.
- No delete/archive operation — `brand-model`'s domain is append-only by design (every
  change is a new revision, nothing is ever deleted), so this store doesn't invent one
  either. If a future phase adds real archive semantics to `brand-model`, this is the
  layer that would persist that state change, not redesign it.
