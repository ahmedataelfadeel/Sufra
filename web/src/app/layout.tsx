import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

import { Shell } from '@/components/Shell';
import { StoreProvider } from '@/lib/store';
import './globals.css';

const hanken = localFont({
  variable: '--font-hanken',
  display: 'swap',
  src: [
    { path: '../fonts/HankenGrotesk-400.woff2', weight: '400' },
    { path: '../fonts/HankenGrotesk-500.woff2', weight: '500' },
    { path: '../fonts/HankenGrotesk-600.woff2', weight: '600' },
    { path: '../fonts/HankenGrotesk-700.woff2', weight: '700' },
    { path: '../fonts/HankenGrotesk-800.woff2', weight: '800' },
  ],
});

// Only for the Arabic "سفرة" beside the wordmark.
const reem = localFont({
  variable: '--font-reem',
  display: 'swap',
  src: [{ path: '../fonts/ReemKufi-600-arabic.woff2', weight: '600' }],
});

export const metadata: Metadata = {
  title: { default: 'Sufra', template: '%s · Sufra' },
  description: 'Rank the halal spots you love, see where your friends eat, and find certified halal food near you.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.png', apple: '/icon.png' },
  appleWebApp: { capable: true, title: 'Sufra', statusBarStyle: 'default' },
};

export const viewport: Viewport = { themeColor: '#FFFFFF', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${hanken.variable} ${reem.variable}`}>
      <body className="bg-paper text-ink antialiased">
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
