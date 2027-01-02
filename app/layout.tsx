import React from 'react';
import type { Metadata } from 'next';
import { Inter, Spectral } from 'next/font/google';

import { VisitorCounts } from '@/components/visitor-counts';

import './globals.css';

// The font of the whole public site. To change it, change only this.
const siteFont = Spectral({
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
  variable: '--font-site',
});
// Only /ops uses this (see globals.css), so other pages do not preload it.
const opsFont = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-ops',
});

export const metadata: Metadata = {
  title: 'Meadow & Co Photography',
  description:
    'Book your professional portrait photography session. Couples, families, and group sessions available.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${siteFont.variable} ${opsFont.variable} font-sans antialiased`}
      >
        {children}
        {/* Not in previews, which would count our own visits. */}
        {process.env.VERCEL_ENV === 'production' ? <VisitorCounts /> : null}
      </body>
    </html>
  );
}
