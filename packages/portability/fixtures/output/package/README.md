# Nordlight Systems — portable brand + campaign context package

Phase 0, Step H demonstration: a self-describing package of one fictional brand's canonical
data plus one campaign's deliverables, exported in a form that doesn't depend on this repo's
code to be read, understood, or acted on.

## What's in here

See `manifest.json`'s `files` array for the authoritative list; in short:

- **Editable source** (`identity.json`, `tokens.json`, `rules.json`, `assets-manifest.json`,
  `campaign-brief.json`, `deliverables/*.json`) — the canonical records themselves.
- **Rendered** (`tokens.css`, `exports/landing-page.html`) — real output generated from the
  editable source, not a mockup.
- **Preview** (`exports/landing-page-preview.png`) — a screenshot for human review only.
- **Instructions** (this file, `AGENTS.md`) — how to read the rest.

## Not production-ready

See `manifest.json`'s `productionReady` / `productionReadyNote` fields. This package has not
been validated for accessibility, cross-client rendering, or any production distribution path.
