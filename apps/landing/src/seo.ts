import type { Metadata } from 'next';
import { CONTACT_EMAIL, LOCALES, SITE_URL, STORE_LINKS, isLocale, url, type Locale, type PagePath } from '@/site';
import { notFound } from 'next/navigation';

export type LangParams = { params: Promise<{ lang: string }> };

export async function langOf(params: LangParams['params']): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}

// Per-page metadata: canonical, hreflang alternates (x-default is Arabic), Open Graph and Twitter cards.
export function pageMetadata(lang: Locale, path: PagePath, title: string, description: string): Metadata {
  const languages = Object.fromEntries(LOCALES.map((l) => [l, url(l, path)]));
  const image = { url: `/og-${lang}.png`, width: 1200, height: 630, alt: title };
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: url(lang, path), languages: { ...languages, 'x-default': url('ar', path) } },
    openGraph: {
      type: 'website',
      siteName: lang === 'ar' ? 'جزلة' : 'Jazla',
      title,
      description,
      url: url(lang, path),
      locale: lang === 'ar' ? 'ar_SA' : 'en_US',
      alternateLocale: lang === 'ar' ? 'en_US' : 'ar_SA',
      images: [image],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
    icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
  };
}

export function jsonLd(lang: Locale, description: string) {
  const name = lang === 'ar' ? 'جزلة' : 'Jazla';
  const stores = Object.values(STORE_LINKS).filter((l): l is string => !!l && l.startsWith('http'));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name,
        alternateName: lang === 'ar' ? 'Jazla' : 'جزلة',
        url: SITE_URL,
        logo: `${SITE_URL}/images/logo-jazla-on-light.svg`,
        email: CONTACT_EMAIL,
        areaServed: [
          { '@type': 'City', name: lang === 'ar' ? 'مكة المكرمة' : 'Makkah' },
          { '@type': 'City', name: lang === 'ar' ? 'الطائف' : 'Taif' },
        ],
        contactPoint: { '@type': 'ContactPoint', email: CONTACT_EMAIL, contactType: 'customer support', availableLanguage: ['ar', 'en'] },
      },
      {
        '@type': 'MobileApplication',
        name,
        description,
        operatingSystem: 'Android, iOS',
        applicationCategory: 'ShoppingApplication',
        inLanguage: ['ar', 'en'],
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'SAR' },
        publisher: { '@id': `${SITE_URL}/#organization` },
        ...(stores.length ? { downloadUrl: stores } : {}),
      },
    ],
  };
}
