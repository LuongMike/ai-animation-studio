import type { Metadata } from 'next';

import type { ReactNode } from 'react';
import { AppLayout } from '@/components/layout/app-layout';

import './globals.css';

export const metadata: Metadata = {
  title: 'AI Animation Studio',
  description: 'Phase 0 technical foundation',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AppLayout>{children}</AppLayout>
      </body>
    </html>
  );
}
