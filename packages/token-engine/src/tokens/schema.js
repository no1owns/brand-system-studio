// Design Tokens Community Group (DTCG) Format Module — schema primitives.
//
// PROVENANCE (updated Phase 1A, docs/DECISIONS.md D15): Phase 0 could not
// reach the published spec text from this environment and flagged the
// `color` $value shape as the one real unverified assumption. Phase 1A
// cloned the spec's own source repository (design-tokens/community-group,
// technical-reports/format/ and technical-reports/color/color-type.md) and
// checked every TOKEN_TYPES entry below against it directly. The structured
// color shape `{colorSpace, components, alpha?, hex?}` is confirmed exactly
// correct, down to the optional alpha/hex fields — see
// technical-reports/color/color-type.md's own "Format" section and example.
// A plain hex string is still accepted here on input as a convenience
// (normalized to the structured shape), which the spec itself does not
// define as a token $value — documented honestly as this implementation's
// own input-ergonomics choice, not a spec-defined form.
//
// Full comparison results, including real gaps found and NOT fixed here
// (cubicBezier/duration/gradient/transition/strokeStyle types; $ref/$extends/
// $root/$deprecated/$schema; per-colorSpace component range validation), are
// in docs/VALIDATION.md's "DTCG shape vs. the real published spec" section.
// One real bug WAS fixed here: the `none` keyword (spec: "the 'none' keyword
// to indicate that a component is missing, or not applicable") is now
// accepted in a color's `components` array — previously rejected outright.

export const RESERVED_CHARS = /[.{}$]/;

export function isValidName(name) {
  return typeof name === 'string' && name.length > 0 && !RESERVED_CHARS.test(name);
}

// Supported $type values. Each entry describes its $value shape and a
// shape-checker used by validate.js. Composite types reference *shapes*,
// not resolved values — their sub-fields may themselves be alias strings.
export const TOKEN_TYPES = {
  color: {
    description:
      'A color in a defined color space. $value is {colorSpace, components, alpha?, hex?} ' +
      'per DTCG 2025.10 (structured form). A plain hex string is accepted on input and ' +
      'normalized to this shape, for compatibility with older/simpler token sources.',
    check(value) {
      if (typeof value === 'string') return /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(value);
      if (value && typeof value === 'object') {
        if (!Array.isArray(value.components) || value.components.length !== 3) return false;
        // Per spec, a component may be a number OR the literal string "none"
        // (CSS Color 4's "missing component" keyword). Range-checking only
        // applies to numeric components; this app's own seed data is all
        // sRGB ([0,1] per component), so the [0,1] bound is kept — see
        // docs/VALIDATION.md for the documented gap on other color spaces
        // (e.g. HSL, LCH) whose components have different valid ranges.
        if (!value.components.every((c) => c === 'none' || (typeof c === 'number' && c >= 0 && c <= 1))) return false;
        if (typeof value.colorSpace !== 'string') return false;
        if (value.alpha !== undefined && (typeof value.alpha !== 'number' || value.alpha < 0 || value.alpha > 1)) return false;
        if (value.hex !== undefined && !/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.hex)) return false;
        return true;
      }
      return false;
    },
  },
  dimension: {
    description: '$value is {value: number, unit: "px"|"rem"}.',
    check(value) {
      return (
        value && typeof value === 'object' &&
        typeof value.value === 'number' &&
        (value.unit === 'px' || value.unit === 'rem')
      );
    },
  },
  fontFamily: {
    description: '$value is a string or an array of strings (fallback stack).',
    check(value) {
      if (typeof value === 'string') return value.length > 0;
      if (Array.isArray(value)) return value.length > 0 && value.every((v) => typeof v === 'string');
      return false;
    },
  },
  fontWeight: {
    description:
      '$value is a number 1-1000, or one of the DTCG fontWeight keyword aliases ' +
      '(thin, extra-light, light, normal, medium, semi-bold, bold, extra-bold, black, and a ' +
      'few synonyms). This app only emits weights the active font family actually ships.',
    keywords: new Set([
      'thin', 'hairline', 'extra-light', 'ultra-light', 'light', 'normal', 'regular', 'book',
      'medium', 'semi-bold', 'demi-bold', 'bold', 'extra-bold', 'ultra-bold', 'black', 'heavy',
      'extra-black', 'ultra-black',
    ]),
    check(value) {
      if (typeof value === 'number') return value >= 1 && value <= 1000;
      if (typeof value === 'string') return TOKEN_TYPES.fontWeight.keywords.has(value);
      return false;
    },
  },
  number: {
    description: '$value is a plain JSON number (e.g. a unitless line-height multiplier).',
    check(value) {
      return typeof value === 'number' && Number.isFinite(value);
    },
  },
  string: {
    description: '$value is a plain string (used for free-text tokens, e.g. a density label).',
    check(value) {
      return typeof value === 'string';
    },
  },
  // Composite: references the *names* of its sub-fields; each sub-field's
  // value is itself either a literal of the implied sub-type or an alias
  // string. Resolution walks into these explicitly (see resolve.js).
  typography: {
    description:
      '$value is {fontFamily, fontSize, fontWeight, lineHeight, letterSpacing}; each field ' +
      'holds a literal of its implied type or an alias string to a token of that type.',
    subfields: { fontFamily: 'fontFamily', fontSize: 'dimension', fontWeight: 'fontWeight', lineHeight: 'number', letterSpacing: 'dimension' },
    check(value) {
      if (!value || typeof value !== 'object') return false;
      const required = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight'];
      return required.every((k) => k in value);
    },
  },
  border: {
    description: '$value is {color, width, style}; color/width may be aliases.',
    subfields: { color: 'color', width: 'dimension', style: 'string' },
    check(value) {
      return !!value && typeof value === 'object' && 'color' in value && 'width' in value;
    },
  },
  shadow: {
    description: '$value is {color, offsetX, offsetY, blur, spread}; color/dimensions may be aliases.',
    subfields: { color: 'color', offsetX: 'dimension', offsetY: 'dimension', blur: 'dimension', spread: 'dimension' },
    check(value) {
      return !!value && typeof value === 'object' && 'color' in value && 'offsetX' in value && 'offsetY' in value;
    },
  },
};

export const COMPOSITE_TYPES = new Set(
  Object.entries(TOKEN_TYPES)
    .filter(([, def]) => def.subfields)
    .map(([name]) => name)
);

export function isToken(node) {
  return !!node && typeof node === 'object' && !Array.isArray(node) && '$value' in node;
}

export function isGroup(node) {
  return !!node && typeof node === 'object' && !Array.isArray(node) && !('$value' in node);
}
