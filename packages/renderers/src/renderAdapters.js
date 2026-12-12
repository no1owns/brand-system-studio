// Phase 1A: extracted from campaign-fixture (Phase 0 Steps F/H) into its own
// package — see docs/DECISIONS.md D11. Nothing in here is Nordlight-specific
// or fixture-specific: every value is a function parameter (system, theme,
// identity, channel options). Each function pulls the CURRENT resolved
// value of a brand token and embeds it in channel-appropriate markup —
// nothing hand-types a hex code or a pixel size — so re-running these after
// a token change produces genuinely different output, not a stale copy.
import { resolveToken, colorToCss, dimensionToCss } from '@brand-system-studio/token-engine';

function color(system, theme, path) {
  const r = resolveToken(path, system, theme);
  if (!r.ok) throw new Error(`renderAdapters: could not resolve color ${path}: ${r.error}`);
  return colorToCss(r.value);
}

function typography(system, theme, path) {
  const r = resolveToken(path, system, theme);
  if (!r.ok) throw new Error(`renderAdapters: could not resolve typography ${path}: ${r.error}`);
  const v = r.value;
  return {
    fontFamily: Array.isArray(v.fontFamily) ? v.fontFamily.join(', ') : v.fontFamily,
    fontSize: dimensionToCss(v.fontSize),
    fontWeight: String(v.fontWeight),
    lineHeight: String(v.lineHeight),
    letterSpacing: v.letterSpacing ? dimensionToCss(v.letterSpacing) : undefined,
  };
}

function typographyCss(t) {
  return `font-family:${t.fontFamily};font-size:${t.fontSize};font-weight:${t.fontWeight};line-height:${t.lineHeight};${t.letterSpacing ? `letter-spacing:${t.letterSpacing};` : ''}`;
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// overrides: { 'semantic.color.surface.default': '#0a0a0a' } — an explicit,
// recorded intentional override (see campaign.js), never a silent swap.
function withOverride(system, theme, path, overrides) {
  return Object.prototype.hasOwnProperty.call(overrides, path) ? overrides[path] : color(system, theme, path);
}

export function renderLandingPage(system, theme, identity, { logoRef } = {}) {
  const surface = color(system, theme, 'semantic.color.surface.default');
  const textPrimary = color(system, theme, 'semantic.color.text.primary');
  const textMuted = color(system, theme, 'semantic.color.text.muted');
  const action = color(system, theme, 'semantic.color.action.primary');
  const heading = typography(system, theme, 'semantic.typography.heading.1');
  const body = typography(system, theme, 'semantic.typography.body.default');

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${escapeHtml(identity.name)} — Launch</title></head>
<body style="margin:0;background:${surface};color:${textPrimary};${typographyCss(body)}">
  <main style="max-width:720px;margin:0 auto;padding:64px 24px;">
    <img src="${logoRef ?? ''}" alt="${escapeHtml(identity.name)} mark" width="160" height="40" />
    <h1 style="${typographyCss(heading)}margin:32px 0 16px;color:${textPrimary};">${escapeHtml(identity.tagline)}</h1>
    <p style="color:${textMuted};">${escapeHtml(identity.messagingPillars.join(' · '))}</p>
    <a href="#" style="display:inline-block;margin-top:24px;padding:12px 24px;background:${action};color:${surface};text-decoration:none;border-radius:6px;">Get started</a>
  </main>
</body>
</html>
`;
}

export function renderSocialGraphic(system, theme, identity) {
  const surface = color(system, theme, 'semantic.color.surface.default');
  const textPrimary = color(system, theme, 'semantic.color.text.primary');
  const action = color(system, theme, 'semantic.color.action.primary');
  const heading = typography(system, theme, 'semantic.typography.heading.2');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" height="1080">
  <rect width="1080" height="1080" fill="${surface}" />
  <rect x="0" y="0" width="1080" height="16" fill="${action}" />
  <text x="80" y="520" font-family="${heading.fontFamily}" font-size="64" font-weight="${heading.fontWeight}" fill="${textPrimary}">${escapeHtml(identity.tagline)}</text>
  <text x="80" y="600" font-family="${heading.fontFamily}" font-size="28" fill="${action}">${escapeHtml(identity.name)}</text>
</svg>
`;
}

export function renderDisplayAd(system, theme, identity, overrides = {}) {
  const surface = withOverride(system, theme, 'semantic.color.surface.default', overrides);
  const textPrimary = withOverride(system, theme, 'semantic.color.text.primary', overrides);
  const action = color(system, theme, 'semantic.color.action.primary');
  const heading = typography(system, theme, 'semantic.typography.heading.2');

  return `<!doctype html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;width:300px;height:250px;overflow:hidden;background:${surface};${typographyCss(heading)}">
  <div style="padding:20px;color:${textPrimary};">
    <p style="margin:0 0 12px;">${escapeHtml(identity.tagline)}</p>
    <a href="#" style="display:inline-block;padding:8px 16px;background:${action};color:${surface};text-decoration:none;border-radius:4px;font-size:14px;">Learn more</a>
  </div>
</body></html>
`;
}

export function renderEmail(system, theme, identity) {
  // Email clients don't reliably support CSS variables or <style> blocks,
  // so every value here is inlined per-element — still resolved from the
  // live tokens, just formatted for the channel's real constraints.
  const surface = color(system, theme, 'semantic.color.surface.default');
  const textPrimary = color(system, theme, 'semantic.color.text.primary');
  const textMuted = color(system, theme, 'semantic.color.text.muted');
  const action = color(system, theme, 'semantic.color.action.primary');
  const body = typography(system, theme, 'semantic.typography.body.default');

  return `<!doctype html>
<html><body style="margin:0;background:${surface};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="${typographyCss(body)}">
<tr><td style="padding:32px 24px;color:${textPrimary};">
<p>${escapeHtml(identity.tagline)}</p>
<p style="color:${textMuted};">${escapeHtml(identity.messagingPillars.join(' · '))}</p>
<a href="#" style="color:${action};">Read the announcement &rarr;</a>
</td></tr>
</table>
</td></tr></table>
</body></html>
`;
}

// One dispatcher by channel, so a caller that only knows a deliverable's
// channel (change-impact's propose step, Step G) doesn't need to know each
// render function's own signature. `options.logoRef` only matters for
// landing-page; `options.overrides` only matters where a deliverable has
// recorded intentional overrides (e.g. display-ad) — both are ignored by
// the channels that don't use them.
export function renderDeliverable(channel, system, theme, identity, options = {}) {
  if (channel === 'landing-page') return { html: renderLandingPage(system, theme, identity, { logoRef: options.logoRef }) };
  if (channel === 'social') return { svg: renderSocialGraphic(system, theme, identity) };
  if (channel === 'display-ad') return { html: renderDisplayAd(system, theme, identity, options.overrides ?? {}) };
  if (channel === 'email') return { html: renderEmail(system, theme, identity) };
  throw new Error(`renderAdapters: no render adapter for channel "${channel}"`);
}
