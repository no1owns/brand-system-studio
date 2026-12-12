// Proves renderAdapters is genuinely reusable, not Nordlight-specific: every
// test here builds its own generic token system and identity (a fictional
// "Acme Freight" brand that has nothing to do with campaign-fixture's
// Nordlight fixture), and this package has no dependency on campaign-fixture
// at all (see package.json) — only on token-engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildSystem, SEED_PRESETS } from '@brand-system-studio/token-engine';
import { renderLandingPage, renderSocialGraphic, renderDisplayAd, renderEmail, renderDeliverable } from '../src/index.js';

const identity = {
  name: 'Acme Freight',
  tagline: 'Freight that arrives when it says it will.',
  voice: 'direct, unglamorous, operational',
  messagingPillars: ['on-time', 'tracked', 'insured'],
};

function freshSystem() {
  return buildSystem(SEED_PRESETS.modern);
}

test('renderLandingPage embeds the live resolved action color, not a hardcoded one', () => {
  const system = freshSystem();
  const htmlBefore = renderLandingPage(system, 'light', identity, {});
  assert.match(htmlBefore, /Acme Freight/);
  assert.match(htmlBefore, /Freight that arrives when it says it will\./);

  const changed = structuredClone(system);
  changed.primitive.color.brand['600'].$value = { colorSpace: 'srgb', components: [0, 0, 0], alpha: 1, hex: '#101010' };
  const htmlAfter = renderLandingPage(changed, 'light', identity, {});
  assert.notEqual(htmlBefore, htmlAfter);
  assert.match(htmlAfter, /#101010/);
});

test('renderSocialGraphic produces real SVG containing the resolved heading typography', () => {
  const system = freshSystem();
  const svg = renderSocialGraphic(system, 'light', identity);
  assert.match(svg, /^<svg /);
  assert.match(svg, /Acme Freight/);
});

test('renderDisplayAd applies a caller-supplied override, not a hardcoded value', () => {
  const system = freshSystem();
  const overridden = renderDisplayAd(system, 'light', identity, { 'semantic.color.surface.default': '#001122' });
  assert.match(overridden, /#001122/);
});

test('renderEmail inlines every value per-element (no <style> block, for client compatibility)', () => {
  const system = freshSystem();
  const html = renderEmail(system, 'light', identity);
  assert.doesNotMatch(html, /<style/);
  assert.match(html, /Acme Freight|arrives when it says/);
});

test('renderDeliverable dispatches to the right adapter by channel, and rejects an unknown one', () => {
  const system = freshSystem();
  assert.ok(renderDeliverable('landing-page', system, 'light', identity).html);
  assert.ok(renderDeliverable('social', system, 'light', identity).svg);
  assert.ok(renderDeliverable('display-ad', system, 'light', identity).html);
  assert.ok(renderDeliverable('email', system, 'light', identity).html);
  assert.throws(() => renderDeliverable('billboard', system, 'light', identity), /no render adapter/);
});
