// Public API barrel. Internal submodules under tokens/, export/, and
// state/ are implementation detail — see docs/DECISIONS.md D10. Every
// other package in this workspace imports only from here.
export { readCharacter, characterBand } from './tokens/character.js';
export {
  hexToRgb, rgbToHex, rgbToHsl, hslToRgb, hexToHsl, hslToHex,
  relativeLuminance, contrastRatio, generateTonalScale, generateNeutralScale,
} from './tokens/color-math.js';
export { buildPrimitives, buildSemantic, buildComponents, SEED_PRESETS, buildSystem } from './tokens/defaults.js';
export { getAtPath, setTokenValue, setTokenAlias, renameTokenPath, regenerateScale } from './tokens/edit.js';
export { FONT_CATALOG, fontStackCss, closestAvailableWeight, LEGACY_DIRECTIONS } from './tokens/fonts.js';
export { GUIDED_DIMENSIONS, computeGuidedEdits } from './tokens/guided.js';
export { reviewDTCGImport, applyDTCGImport } from './tokens/importDTCG.js';
export {
  PROJECT_SCHEMA_VERSION, makeSystemEntry, emptyProjectDocument, isLegacyV1Shape,
  migrateV1ToV2, loadAndMigrate, createSnapshot,
} from './tokens/migrate.js';
export { mergeForTheme, validateSystem, resolveToken, flattenSystem } from './tokens/project.js';
export { parseAlias, makeAlias, flatten, resolve, resolveComposite, resolveAll } from './tokens/resolve.js';
export { RESERVED_CHARS, isValidName, TOKEN_TYPES, COMPOSITE_TYPES, isToken, isGroup } from './tokens/schema.js';
export { colorToCss, dimensionToCss, cssVarName, toCSSVariables, toCompositeCSSVariables, toDTCG } from './tokens/serialize.js';
export { validateDocument, findMergeConflicts } from './tokens/validate.js';
export { buildAgentPackage, buildAgentZip } from './export/agentPackage.js';
export { buildThemedCSS } from './export/cssExport.js';
export { generateDesignDoc } from './export/designDoc.js';
export { exportThemeTokens, exportAllThemeTokens } from './export/dtcgExport.js';
export { createZip } from './export/zip.js';
export { createHistoryState, reducer, validateProject as validateHistoryProject } from './state/historyReducer.js';
