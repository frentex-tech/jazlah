import { cityName, DEFAULT_CITIES } from '@/cities';
import type { Metadata } from 'next';
import { CONTACT_EMAIL, LOCALES, SITE_URL, STORE_LINKS, isLocale, url, type Locale, type PagePath } from '@/site';
import { text, type Product, type Vendor } from '@/catalog';
import { categoryPath, productPath, storePath } from '@/links';
import { notFound } from 'next/navigation';

export type LangParams = { params: Promise<{ lang: string }> };

export async function langOf(params: LangParams['params']): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}

export function siteName(lang: Locale): string {
  return lang === 'ar' ? 'جزلة' : 'Jazla';
}

export function formatTitle(lang: Locale, pageTitle: string): string {
  const brand = siteName(lang);
  if (pageTitle.includes(brand)) return pageTitle;
  return `${pageTitle} | ${brand}`;
}

export function truncateDescription(raw: string, max = 160): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

// Per-page metadata: canonical, hreflang alternates (x-default is Arabic), Open Graph and Twitter cards.
export function pageMetadata(
  lang: Locale,
  path: PagePath,
  title: string,
  description: string,
  imageUrl?: string | null,
): Metadata {
  const fullTitle = formatTitle(lang, title);
  const desc = truncateDescription(description);
  const languages = Object.fromEntries(LOCALES.map((l) => [l, url(l, path)]));
  const ogImage = imageUrl
    ? { url: imageUrl, alt: fullTitle }
    : { url: `/og-${lang}.png`, width: 1200, height: 630, alt: fullTitle };
  return {
    metadataBase: new URL(SITE_URL),
    title: fullTitle,
    description: desc,
    alternates: { canonical: url(lang, path), languages: { ...languages, 'x-default': url('ar', path) } },
    openGraph: {
      type: 'website',
      siteName: siteName(lang),
      title: fullTitle,
      description: desc,
      url: url(lang, path),
      locale: lang === 'ar' ? 'ar_SA' : 'en_US',
      alternateLocale: lang === 'ar' ? 'en_US' : 'ar_SA',
      images: [ogImage],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description: desc, images: [ogImage.url] },
    icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
  };
}

export function productMetadata(lang: Locale, product: Product, fallbackDescription: string): Metadata {
  const name = text(product.name, lang) || siteName(lang);
  const desc = text(product.description, lang) || fallbackDescription;
  const image = product.images[0]?.url ?? null;
  return pageMetadata(lang, productPath(product), name, desc, image);
}

export function storeMetadata(lang: Locale, vendor: Vendor, fallbackDescription: string): Metadata {
  const name = text(vendor.name, lang) || siteName(lang);
  const desc = text(vendor.description, lang) || fallbackDescription;
  const image = vendor.coverUrl ?? vendor.logoUrl ?? null;
  return pageMetadata(lang, storePath(vendor), name, desc, image);
}

export type BreadcrumbItem = { name: string; path?: string };

export function breadcrumbJsonLd(lang: Locale, items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      ...(item.path !== undefined ? { item: `${SITE_URL}/${lang}/${item.path}` } : {}),
    })),
  };
}

export function productJsonLd(lang: Locale, product: Product, homeLabel: string, productsLabel: string) {
  const name = text(product.name, lang);
  const description = truncateDescription(text(product.description, lang), 300);
  const vendorName = text(product.vendor?.name, lang) || siteName(lang);
  const categoryName = text(product.category?.name, lang);
  const productUrl = `${SITE_URL}${url(lang, productPath(product))}`;
  const images = product.images.map((i) => i.url).filter(Boolean);
  const priceSar =
    product.minPriceHalalas && product.minPriceHalalas > 0
      ? (product.minPriceHalalas / 100).toFixed(2)
      : undefined;

  const crumbs: BreadcrumbItem[] = [
    { name: homeLabel, path: '' },
    { name: productsLabel, path: 'products/' },
    ...(categoryName ? [{ name: categoryName, path: categoryPath(product.category) }] : []),
    { name, path: productPath(product) },
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name,
        ...(description ? { description } : {}),
        ...(images.length > 0 ? { image: images } : {}),
        sku: product.id,
        url: productUrl,
        brand: { '@type': 'Brand', name: vendorName },
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'SAR',
          ...(priceSar ? { price: priceSar } : {}),
          availability: product.isAvailable
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          seller: { '@type': 'Organization', name: vendorName },
        },
        ...(product.ratingCount && product.ratingCount > 0 && product.ratingAvg != null
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: Number(product.ratingAvg.toFixed(1)),
                reviewCount: product.ratingCount,
                bestRating: 5,
                worstRating: 1,
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          ...(item.path !== undefined ? { item: `${SITE_URL}/${lang}/${item.path}` } : {}),
        })),
      },
    ],
  };
}

export function storeJsonLd(lang: Locale, vendor: Vendor, homeLabel: string, storesLabel: string) {
  const name = text(vendor.name, lang) || siteName(lang);
  const description = truncateDescription(text(vendor.description, lang), 300);
  const storeUrl = `${SITE_URL}${url(lang, storePath(vendor))}`;
  const image = vendor.coverUrl ?? vendor.logoUrl ?? undefined;
  const crumbs: BreadcrumbItem[] = [
    { name: homeLabel, path: '' },
    { name: storesLabel, path: 'stores/' },
    { name, path: storePath(vendor) },
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Store',
        name,
        url: storeUrl,
        ...(description ? { description } : {}),
        ...(image ? { image } : {}),
        ...(vendor.city
          ? {
              address: {
                '@type': 'PostalAddress',
                addressLocality: vendor.city,
                addressCountry: 'SA',
              },
            }
          : {}),
        ...(vendor.ratingCount && vendor.ratingCount > 0 && vendor.ratingAvg != null
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: Number(vendor.ratingAvg.toFixed(1)),
                reviewCount: vendor.ratingCount,
                bestRating: 5,
                worstRating: 1,
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          ...(item.path !== undefined ? { item: `${SITE_URL}/${lang}/${item.path}` } : {}),
        })),
      },
    ],
  };
}

export function faqJsonLd(items: ReadonlyArray<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

/** One line of markdown as the visitor reads it: no list marks, link addresses or emphasis. */
function plainText(line: string): string {
  return line
    .replace(/^(?:[-*+]|\d+\.|>)\s+/, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .trim();
}

export function extractFaqItemsFromMarkdown(markdown: string): Array<{ q: string; a: string }> {
  const lines = markdown.split(/\r?\n/);
  const items: Array<{ q: string; a: string }> = [];
  let currentQ: string | null = null;
  let currentA: string[] = [];

  const flush = () => {
    if (currentQ) {
      const a = currentA.join(' ').replace(/\s+/g, ' ').trim();
      if (a) items.push({ q: currentQ, a });
    }
    currentQ = null;
    currentA = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    const heading = /^#{2,3}\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      currentQ = plainText(heading[1]);
    } else if (currentQ && line && !line.startsWith('#')) {
      currentA.push(plainText(line));
    }
  }
  flush();
  return items;
}

export function jsonLd(lang: Locale, description: string, cities: readonly string[] = DEFAULT_CITIES) {
  const name = siteName(lang);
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
        areaServed: cities.map((city) => ({ '@type': 'City', name: cityName(city, lang) })),
        contactPoint: {
          '@type': 'ContactPoint',
          email: CONTACT_EMAIL,
          contactType: 'customer support',
          availableLanguage: ['ar', 'en'],
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/${lang}/`,
        name,
        inLanguage: lang,
        publisher: { '@id': `${SITE_URL}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/${lang}/products/?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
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
