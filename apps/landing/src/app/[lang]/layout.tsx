import { landingColors } from '../../../../../packages/config/themes';
import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { body, display } from '../fonts';
import { LOCALES } from '@/site';
import { langOf, type LangParams } from '@/seo';
import { DataProvider } from '@/client';
import { CartProvider } from '@/features/cart/useCart';
import { RevealObserver } from '@/components/Reveal';
import { REVEAL_BOOT } from '@/components/revealBoot';
import { SmoothScroll } from '@/components/SmoothScroll';
import { Toaster } from '@/components/Toaster';
import { OfflineNotice } from '@/components/OfflineNotice';
import '../globals.css';

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));
export const viewport: Viewport = { themeColor: landingColors['header-bg'], width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children, params }: { children: ReactNode } & LangParams) {
  const lang = await langOf(params);
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className={`${body.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: REVEAL_BOOT }} />
      </head>
      <body suppressHydrationWarning>
        <RevealObserver />
        <SmoothScroll />
        <Toaster />
        <OfflineNotice lang={lang} />
        <DataProvider>
          <CartProvider>{children}</CartProvider>
        </DataProvider>
      </body>
    </html>
  );
}
