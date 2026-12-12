// Schema migrations applied on READ, never on write: a record on disk may
// have been written under an older brand-model schemaVersion than the one
// this code currently validates against. Each migration is additive and
// narrow — exactly what actually changed between two real versions, not a
// speculative general-purpose transform.
import { SCHEMA_VERSION } from '@brand-system-studio/brand-model';

// 0.1.0 -> 0.2.0: Phase 1A added the 'messaging' Dependency type (see
// docs/DECISIONS.md D12). Purely additive — no 0.1.0-shaped entity's
// existing fields need to change, only the stamped version string itself.
const MIGRATIONS = {
  '0.1.0': (entity) => ({ ...entity, schemaVersion: '0.2.0' }),
};

export class MigrationError extends Error {}

// Applies migrations in sequence until the entity is at the current
// schemaVersion, or throws if there's no registered path from whatever
// version it's stamped with — never silently guesses.
export function migrateEntity(entity) {
  let current = entity;
  let guard = 0;
  while (current.schemaVersion !== SCHEMA_VERSION) {
    const migrate = MIGRATIONS[current.schemaVersion];
    if (!migrate) {
      throw new MigrationError(`no migration registered from schemaVersion ${JSON.stringify(current.schemaVersion)} to ${SCHEMA_VERSION}`);
    }
    current = migrate(current);
    guard += 1;
    if (guard > 10) throw new MigrationError('migration chain exceeded 10 steps — likely a cycle in MIGRATIONS');
  }
  return current;
}
