// What build.ts contributes to the manifest, and app.tsx reads back with
// contribution<BrandFoundationContribution>(manifest, 'brand-foundation').
// Kept minimal on purpose for the Phase 0 feasibility check: just enough of
// the canonical brand-model shape to prove the module can read and render
// real, schema-validated data rather than hand-rolled module-local state.
export type BrandFoundationContribution = {
  brand: { id: string; name: string; currentVersionId: string | null } | null;
  version: {
    id: string;
    status: 'draft' | 'proposed' | 'approved';
    versionNumber: number;
    identity: { name: string; tagline: string; voice: string; messagingPillars: string[] };
  } | null;
  validationErrors: string[];
};
