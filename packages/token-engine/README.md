# @brand-system-studio/token-engine

A framework-free, DTCG-shaped three-tier (primitive/semantic/component) design token engine: schema, alias resolution, validation, serialization, DTCG/CSS/design-doc/agent-package export, and an undo/redo history reducer. No React, no Vite, no DOM globals — `node --test` is enough to run its suite.

Extracted from `no1owns/ForgeHQ` (`projects/brand-system-studio/source`); see `NOTICE.md` for exactly what changed in extraction and `../../docs/VALIDATION.md` for the actual test run results.

## Use

```js
import { buildSystem, SEED_PRESETS } from './src/tokens/defaults.js';
import { exportThemeTokens } from './src/export/dtcgExport.js';

const system = buildSystem(SEED_PRESETS.editorial);
const dtcg = exportThemeTokens(system, 'light');
```

## Status

The DTCG output here is structurally shaped to the Design Tokens Community Group format (group-level `$type` inheritance, `$value`, token types including the extended `color` object with `colorSpace`/`components`/`alpha`/`hex`). This has been checked by direct inspection of generated output against the published DTCG token structure, not by running the output through Figma, Tokens Studio, or another external DTCG consumer — so compatibility with those specific tools is **not verified**, and nothing here should be read as a claim that it is.

## Test

```sh
pnpm test   # or: node --test tests/*.test.mjs
```

96 tests as of Phase 0 Step C; see `../../docs/VALIDATION.md` for the actual run.
