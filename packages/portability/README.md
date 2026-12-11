# @brand-system-studio/portability

Phase 0, Step H — a portable brand+campaign context package, and at least one real
channel-appropriate export.

## What this proves

That everything built in Steps C–G (tokens, canonical brand/campaign model, a real
campaign) can be assembled into a package that:

1. Is **self-describing**: `manifest.json` lists every file, its purpose, and its
   dependency versions (`brand-model` schema version, `token-engine`/`campaign-fixture`
   package versions) — a consumer with no access to this repo's code can still make sense
   of it.
2. **Clearly distinguishes four kinds of content**, matching the brief's own vocabulary:
   - `editable-source` — the canonical records themselves (`identity.json`, `tokens.json`,
     `rules.json`, `assets-manifest.json`, `campaign-brief.json`, `deliverables/*.json`).
   - `rendered` — real output generated from that source by the actual render adapters
     (`tokens.css`, `exports/landing-page.html`), not a mockup.
   - `preview` — a screenshot for human review only (`exports/landing-page-preview.png`),
     never a deliverable.
   - `instructions` — human/agent-readable guidance (`README.md`, `AGENTS.md`).
3. **Never claims production-readiness.** `manifest.json`'s `productionReady` field is
   `false`, with an explicit note on what hasn't been validated.
4. Includes **one real channel export** (`exports/landing-page.html`) that is genuinely
   portable: the logo is inlined as a base64 `data:` URI rather than a relative file
   path, so the file renders correctly on its own, outside this repo — verified by
   actually opening it in a real headless browser (screenshot sent to the user) rather
   than just inspecting the markup.

## Running it

```sh
node --test tests/*.test.mjs   # 5/5 tests
node scripts/generate.mjs      # writes fixtures/output/package/ + a ZIP archive
```

The ZIP (`fixtures/output/nordlight-context-package.zip`) bundles every text file via
the vendored, dependency-free ZIP writer from `token-engine` (reused as-is, not
reimplemented). The preview PNG isn't in the archive — that writer only handles text
entries — so it's generated separately and shipped alongside the zip. This is a
documented scope choice, not an oversight: see `scripts/generate.mjs`'s header comment.

## Known gaps (carried to `docs/HANDOFF.md`)

- Only one channel (landing page) is made fully self-contained/portable as an export;
  the social/display-ad/email deliverables are recorded in `deliverables/*.json` as
  editable source (their content is in the canonical `DeliverableRevision`, just not
  separately re-exported as standalone files here) but weren't each given their own
  portable export file — doing all four would be straightforward repetition of the same
  pattern, not a new technique, so it was left out as unnecessary for proving the point.
- No signing/integrity mechanism (e.g. a checksum manifest) — a real distribution
  package would want one.
- The ZIP writer is text-only; a real implementation would need binary entry support
  (for the preview PNG, or real embedded image/font assets) rather than shipping the
  preview alongside the archive.
