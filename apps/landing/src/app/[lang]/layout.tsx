import { defaults } from '../../../../../packages/config/themes';
import preset from '../../../../../packages/config/tailwind-preset';
import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import localFont from 'next/font/local';
import { LOCALES } from '@/site';
import { langOf, type LangParams } from '@/seo';
import '../globals.css';

// Self-hosted (OFL, licences in src/fonts): no request to a font CDN.
const body = localFont({
  src: [
    { path: '../../fonts/ReadexPro-Regular.ttf', weight: '400' },
    { path: '../../fonts/ReadexPro-Medium.ttf', weight: '500' },
    { path: '../../fonts/ReadexPro-Bold.ttf', weight: '700' },
  ],
  variable: '--font-body',
  display: 'swap',
});
const display = localFont({
  src: [{ path: '../../fonts/ElMessiri-Bold.ttf', weight: '700' }],
  variable: '--font-display',
  display: 'swap',
});

const plex = localFont({
  src: [
    { path: '../../fonts/IBMPlexSansArabic-Regular.ttf', weight: '400' },
    { path: '../../fonts/IBMPlexSansArabic-Medium.ttf', weight: '500' },
    { path: '../../fonts/IBMPlexSansArabic-Bold.ttf', weight: '700' },
  ],
  variable: '--font-plex',
  preload: false,
});
const alexandria = localFont({
  src: '../../fonts/Alexandria.ttf',
  weight: '400 700',
  variable: '--font-alexandria',
  preload: false,
});

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));
export const viewport: Viewport = { themeColor: (preset.theme.colors as Record<string,string>)['brand-deep'], width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children, params }: { children: ReactNode } & LangParams) {
  const lang = await langOf(params);
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} data-font={defaults.fontFamily} data-surface={defaults.surface} className={`${body.variable} ${display.variable} ${plex.variable} ${alexandria.variable}`}>
      <body>{children}</body>
    </html>
  );
}
