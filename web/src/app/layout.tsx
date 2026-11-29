import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

import { Shell } from '@/components/Shell';
import { StoreProvider } from '@/lib/store';
import './globals.css';

const inter = localFont({
  variable: '--font-inter',
  display: 'swap',
  src: [
    { path: '../fonts/Inter_400Regular.ttf', weight: '400' },
    { path: '../fonts/Inter_500Medium.ttf', weight: '500' },
    { path: '../fonts/Inter_600SemiBold.ttf', weight: '600' },
    { path: '../fonts/Inter_700Bold.ttf', weight: '700' },
  ],
});

const fraunces = localFont({
  variable: '--font-fraunces',
  display: 'swap',
  src: [
    { path: '../fonts/Fraunces_600SemiBold.ttf', weight: '600' },
    { path: '../fonts/Fraunces_700Bold.ttf', weight: '700' },
    { path: '../fonts/Fraunces_500Medium_Italic.ttf', weight: '500', style: 'italic' },
  ],
});

export const metadata: Metadata = {
  title: { default: 'Sufra', template: '%s · Sufra' },
  description: 'Rank the halal spots you love, see where your friends eat, and find certified halal food near you.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.png', apple: '/icon.png' },
  appleWebApp: { capable: true, title: 'Sufra', statusBarStyle: 'default' },
};

export const viewport: Viewport = { themeColor: '#FBF7F1', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="bg-paper text-ink antialiased">
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
