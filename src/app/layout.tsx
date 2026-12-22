import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Mona_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { EXAM_CONFIG } from '@/config/exam';
import './globals.css';

const mona = Mona_Sans({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-mona',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${EXAM_CONFIG.brand}, test technique Java et frontend`,
  description:
    '20 questions d’algorithmique Java et 5 questions de frontend, en 35 minutes et en plein écran.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: '#f7faff',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="fr" className={`${mona.variable} ${jetbrains.variable}`}>
      <body>{children}</body>
    </html>
  );
}
