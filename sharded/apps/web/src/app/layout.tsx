import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import '@/styles.css';

export const metadata: Metadata = {
  title: 'Sharded',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-zinc-900 antialiased">{children}</body>
    </html>
  );
}
