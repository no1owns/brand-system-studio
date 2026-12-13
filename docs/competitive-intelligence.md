# Competitive creative intelligence — Phase 1B design addendum

Owner identified Moat Ad Search and Meta Ad Library as references for evaluating differentiation during brand development. Explore a third workspace, Intelligence, alongside Manage and Create; this is a provisional UX direction, not authorization to expand the current engineering release or purchase data.

## References
- Moat Ad Search: historical brand-indexed display creative research; Oracle Advertising shut down in September 2024.
- Meta Ad Library: https://www.facebook.com/ads/library/ — public ad discovery; API coverage is narrower than public UI, especially non-EU commercial ads. https://developers.facebook.com/docs/graph-api/reference/ads_archive/
- Google Ads Transparency Center: https://adstransparency.google.com/
- LinkedIn Ad Library: https://www.linkedin.com/ad-library/home — B2B advertising research.
- TikTok Creative Center: https://ads.tiktok.com/business/creativecenter/ — curated creative examples and trends, not exhaustive advertiser coverage.
- Foreplay: https://www.foreplay.co/discovery and https://www.foreplay.co/api and https://www.foreplay.co/mcp — vendor-described research, tracking, and agent access; candidate provider, not a dependency or verified integration.

## Product experience
1. Define research question, category, geography, time window, direct/adjacent/aspirational brands.
2. Discover via official sources or user-provided links/authorized files; capture source URL, advertiser, channel, observed date, format, copy where permitted, retrieval mode, rights and coverage limits. Distinguish observation from interpretation.
3. Organize visual research boards with annotations, tags, brand and channel filters, and deduplication of variants.
4. Compare identity (palette, type, layout, imagery, logo treatments), messaging (claims, audience, tone, positioning), campaign devices (hooks, formats, CTAs, landing experience, motion). Include public websites and owned channels, not just paid advertising. Separate category conventions from distinctive assets and proposed opportunities.
5. Create evidence-linked differentiation hypotheses; accept, reject, or annotate findings. Push accepted insights into brand strategy, campaign brief and creative task context as reference-only guidance; never treat competitor assets as approved brand assets.
6. During concept review, compare against a selected, dated reference set. Surface observable visual/text similarity with evidence and human review, not an invented uniqueness score or claim of legal clearance. No copying or competitor material in production exports without rights.

## Design requirements
- Research discovery and saved boards; competitor profile and source details; category landscape comparison; concept differentiation review; explicit handoff into Manage/Create.
- Research artifacts remain separate from canonical brand assets; stable links from findings to source evidence and brand/campaign revision.
- UI visibly distinguishes manual observations, machine-extracted features, hypotheses, missing evidence and approved strategic decisions.
- Do not infer competitor spend, targeting, conversion, profitability, or performance from ad longevity or library presence.
- Do not imply comprehensive coverage. Respect source terms, API access, copyright, retention and privacy. No bypassing access controls or automated collection without permission.

## Sequencing
Phase 1B: design screens and fixture-based research journey, no live provider requirement. Phase 1C only if owner approves minimal manual reference/annotation features within scope; otherwise defer implementation. Phase 2: evaluate licensed or official source adapters, similarity tools and research-to-brief integration. Later: optional monitoring with approval, cost and retention controls. No paid subscriptions or scraping in current phase. Keep tool registry provider-neutral; review actual access and licensing before connecting.
