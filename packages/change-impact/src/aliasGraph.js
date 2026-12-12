// Deterministic token dependency tracking — no inference, no heuristics:
// a token path B "depends on" token path A exactly when B's $value is the
// alias string {A} (tokens/resolve.js's own alias syntax), walked
// transitively so a change to a primitive also flags every semantic/
// component token that ultimately resolves through it.
import { flatten, parseAlias } from '../../token-engine/src/tokens/resolve.js';
import { mergeForTheme } from '../../token-engine/src/tokens/project.js';
import { COMPOSITE_TYPES } from '../../token-engine/src/tokens/schema.js';

// path -> the path it directly aliases to, if any (composite sub-fields
// included, since a sub-field can itself be an alias string).
function directAliasesOf(flat) {
  const direct = new Map();
  for (const [path, entry] of flat) {
    if (COMPOSITE_TYPES.has(entry.type) && entry.value && typeof entry.value === 'object') {
      for (const [, subValue] of Object.entries(entry.value)) {
        const target = parseAlias(subValue);
        if (target) {
          if (!direct.has(path)) direct.set(path, new Set());
          direct.get(path).add(target);
        }
      }
      continue;
    }
    const target = parseAlias(entry.value);
    if (target) direct.set(path, new Set([target]));
  }
  return direct;
}

// target -> the set of paths that directly alias to it.
function reverseOf(direct) {
  const reverse = new Map();
  for (const [path, targets] of direct) {
    for (const target of targets) {
      if (!reverse.has(target)) reverse.set(target, new Set());
      reverse.get(target).add(path);
    }
  }
  return reverse;
}

export function buildAliasGraph(system, theme) {
  const flat = flatten(mergeForTheme(system, theme));
  const direct = directAliasesOf(flat);
  const reverse = reverseOf(direct);
  return { flat, direct, reverse };
}

// Every token path transitively affected by a change to `changedPath`:
// changedPath itself, plus every path that (directly or through a chain of
// aliases) ultimately resolves through it. Cycle-safe (visited set).
export function transitivelyAffected(graph, changedPath) {
  const affected = new Set([changedPath]);
  const queue = [changedPath];
  while (queue.length) {
    const current = queue.shift();
    for (const dependent of graph.reverse.get(current) ?? []) {
      if (!affected.has(dependent)) {
        affected.add(dependent);
        queue.push(dependent);
      }
    }
  }
  return affected;
}
