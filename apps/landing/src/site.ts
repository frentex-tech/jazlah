// One place for the facts every page shares.
export const SITE_URL = 'https://jazla-sa.com';
export const CONTACT_EMAIL = 'info@jazla-sa.com';
export const VENDOR_APPLY_URL = 'https://dashboard.jazla-sa.com/ar/vendor/apply';
export const LEGAL_UPDATED = '2026-12-08';

// shortcut: '#' until the store listings are live, replace with the Google Play and App Store URLs then.
export const STORE_LINKS = {
  googlePlay: '#',
  appStore: '#',
} as const;

export const LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const PAGES = ['', 'products/', 'privacy/', 'terms/', 'delete-account/', 'contact/'] as const;
// The product page is one static file for every product (?id=…), so it is not in PAGES (the sitemap).
export type PagePath = (typeof PAGES)[number] | 'products/item/';

export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);
export const url = (lang: Locale, path: PagePath = '') => `/${lang}/${path}`;
