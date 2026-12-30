import type { Metadata } from 'next';

import type { ReactNode } from 'react';
import { AppLayout } from '@/components/layout/app-layout';

import './globals.css';

const THEME_INIT = `(function(){try{var t=localStorage.getItem('studio.theme');var l=localStorage.getItem('studio.language')||'vi';if(t==='dark')document.documentElement.classList.add('dark');document.documentElement.lang=l;}catch(e){}})();`;

export const metadata: Metadata = {
  title: 'AI Animation Studio',
  description: 'AI Animation Studio - Phase 1A Foundation',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="antialiased">
        <AppLayout>{children}</AppLayout>
      </body>
    </html>
  );
}
