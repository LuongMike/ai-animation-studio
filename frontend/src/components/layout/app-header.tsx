import Link from 'next/link';

export function AppHeader() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <Link href="/" className="text-base font-semibold tracking-tight">
          AI Animation Studio
        </Link>
        <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
          Phase 0 Foundation
        </span>
      </div>
    </header>
  );
}
