import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import '@/styles.css';

export const metadata: Metadata = {
  title: 'Sharded',
  icons: { icon: '/favicon.svg' },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-rai-background font-rai font-rai-light text-rai-text">{children}</body>
    </html>
  );
}
