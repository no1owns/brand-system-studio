# @brand-system-studio/renderers

Phase 1A — channel-appropriate render adapters, extracted from `campaign-fixture`
(Phase 0 Steps F/H) into their own package. See `docs/DECISIONS.md` D11.

## Why this is its own package

Nothing in `src/renderAdapters.js` is specific to any one brand or fixture — every
value is a function parameter (`system`, `theme`, `identity`, channel options). It
only *lived* inside the fixture package before; it isn't fixture data itself. Keeping
it there meant any real consumer (like `portability`) had to import "fixture" code to
get ordinary rendering logic — a real violation of Phase 1A's "no app imports from
fixtures" requirement (see `docs/WORKLOG.md`'s Phase 1A inventory).

`tests/renderAdapters.test.mjs` proves the separation is real, not just organizational:
every test builds its own generic brand ("Acme Freight") with no relationship to
`campaign-fixture`'s Nordlight fixture, and this package depends on nothing but
`token-engine` (see `package.json`).

## API

- `renderLandingPage(system, theme, identity, { logoRef })`
- `renderSocialGraphic(system, theme, identity)`
- `renderDisplayAd(system, theme, identity, overrides)`
- `renderEmail(system, theme, identity)`
- `renderDeliverable(channel, system, theme, identity, options)` — dispatches to the
  function above matching `channel`, for callers (like `change-impact`) that only know
  a deliverable's channel string.

## Running it

```sh
node --test tests/*.test.mjs   # 5/5 tests
```
