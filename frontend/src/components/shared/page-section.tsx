import type { ReactNode } from 'react';

interface PageSectionProps {
  title: string;
  description?: string;
  children?: ReactNode;
}

export function PageSection({ title, description, children }: PageSectionProps) {
  return (
    <section className="rounded-lg border border-border bg-card p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description ? (
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      ) : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </section>
  );
}
