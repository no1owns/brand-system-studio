import type { ModuleSpec } from '#studio/module';

// Brand Foundation. This file says what the module is, and what it adds. See src/platform/context/modules.md for everything
// it can say: a section (an address and a folder), a lib prototypes can import, module context and skills, npm dependencies.
export default {
  lib: false,
  id: 'brand-foundation',
  label: 'Brand Foundation',
  version: '0.1.0',
  requires: '0.6.1',
  description: 'Reads and approves the canonical brand identity (name, voice, messaging pillars) from the brand-model package.',
  optional: true,
  section: { key: 'brand-foundation' },
  instructions: [{ path: 'skills/use-brand-foundation/', when: 'asks about Brand Foundation' }],
} satisfies ModuleSpec;
