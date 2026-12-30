'use client';

import { useSystemHealth } from '@/hooks/use-system-health';
import { PageSection } from '@/components/shared/page-section';

const HEALTH_LABELS: Record<ReturnType<typeof useSystemHealth>['state'], string> = {
  idle: 'Not checked',
  checking: 'Checking backend health...',
  up: 'Backend health: UP',
  down: 'Backend health: unreachable',
};

export default function HomePage() {
  const health = useSystemHealth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Workspace placeholder</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Phase 0 foundation is active. Product capabilities will be added in later phases.
        </p>
      </div>
      <PageSection
        title="Foundation status"
        description="Application shell, API service layer, state store, and design tokens are configured."
      >
        <p className="text-sm text-muted-foreground" role="status">
          {HEALTH_LABELS[health.state]}
        </p>
      </PageSection>
    </div>
  );
}
