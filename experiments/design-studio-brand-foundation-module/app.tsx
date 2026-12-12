// Brand Foundation: a minimal page that reads the canonical brand data this
// module's build.ts contributes (not module-local state) and can approve a
// draft brand version through this module's own server route. Phase 0,
// Step E — proving the documented module/build/server contract works with
// real, schema-validated canonical data, not that this is a finished editor.
import { useState } from 'react';
import { createRoute } from '@tanstack/react-router';
import { Home01Icon } from '@hugeicons/core-free-icons';
import type { ModuleApp } from '#studio/ui';
import { APP_NAME, callModule, contribution, useManifest } from '#studio/data';
import type { BrandFoundationContribution } from './contribution.ts';

function Page() {
  const manifest = useManifest();
  const data = contribution<BrandFoundationContribution>(manifest, 'brand-foundation');
  const [version, setVersion] = useState(data?.version ?? null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!data?.brand || !version) {
    return (
      <div className="space-y-2 p-8">
        <h1 className="text-lg font-semibold text-foreground">Brand Foundation</h1>
        <p className="text-sm text-muted-foreground">No brand data yet at src/modules/brand-foundation/data/brand.json.</p>
      </div>
    );
  }

  async function approve() {
    setPending(true);
    setError(null);
    try {
      const result = await callModule<{ version: typeof version }>('brand-foundation', 'approve', { approvedBy: 'studio-owner' });
      setVersion(result.version);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not approve this version.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4 p-8 max-w-2xl">
      <h1 className="text-lg font-semibold text-foreground">Brand Foundation</h1>
      <div className="space-y-1">
        <p className="text-base font-medium text-foreground">{data.brand.name}</p>
        <p className="text-sm text-muted-foreground">{version.identity.tagline}</p>
        <p className="text-sm text-muted-foreground">Voice: {version.identity.voice}</p>
        <p className="text-sm text-muted-foreground">Pillars: {version.identity.messagingPillars.join(', ')}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs uppercase text-muted-foreground">
          Version {version.versionNumber} — {version.status}
        </span>
        {version.status !== 'approved' && (
          <button
            type="button"
            onClick={approve}
            disabled={pending}
            className="rounded border border-border px-2 py-1 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-50"
          >
            {pending ? 'Approving…' : 'Approve this version'}
          </button>
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {data.validationErrors.length > 0 && (
        <p className="text-sm text-destructive">Data file failed validation: {data.validationErrors.join('; ')}</p>
      )}
    </div>
  );
}

export default {
  icon: Home01Icon,
  rail: 'top',
  order: 50,
  routes: root => [
    createRoute({
      getParentRoute: () => root,
      path: 'brand-foundation',
      head: () => ({ meta: [{ title: `Brand Foundation — ${APP_NAME}` }] }),
      component: Page,
    }),
  ],
} satisfies ModuleApp;
