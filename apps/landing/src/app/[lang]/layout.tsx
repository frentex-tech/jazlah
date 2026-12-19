import preset from '../../../../../packages/config/tailwind-preset';
import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { body, display } from '../fonts';
import { LOCALES } from '@/site';
import { langOf, type LangParams } from '@/seo';
import { DataProvider } from '@/client';
import { CartProvider } from '@/features/cart/useCart';
import '../globals.css';

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));
export const viewport: Viewport = { themeColor: (preset.theme.colors as Record<string,string>)['brand-deep'], width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children, params }: { children: ReactNode } & LangParams) {
  const lang = await langOf(params);
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className={`${body.variable} ${display.variable}`}>
      <body>
        <DataProvider>
          <CartProvider>{children}</CartProvider>
        </DataProvider>
      </body>
    </html>
  );
}
