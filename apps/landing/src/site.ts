// One place for the facts every page shares.
export const SITE_URL = 'https://jazla-sa.com';
export const CONTACT_EMAIL = 'info@jazla-sa.com';
export const LEGAL_UPDATED = '2026-12-17';

// null until the store listing is live: the badge shows as "coming soon" instead of a dead link.
export const STORE_LINKS: { googlePlay: string | null; appStore: string | null } = {
  googlePlay: null,
  appStore: null,
};

export const LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const PAGES = ['', 'about/', 'products/', 'stores/', 'privacy/', 'terms/', 'delete-account/', 'contact/', 'faq/', 'partners/'] as const;
// The product page is one static file for every product (?id=…), so it is not in PAGES (the sitemap).
export type PagePath =
  | 'chat/'
  | `chat/${string}/`
  | 'feed/'
  | `feed/${string}/`
  | (typeof PAGES)[number]
  | 'products/item/'
  | `products/${string}/`
  | `categories/${string}/`
  | 'account/'
  | 'account/wallet/'
  | 'account/points/'
  | 'login/'
  | 'signup/'
  | 'account/addresses/'
  | 'cart/'
  | 'checkout/'
  | 'checkout/result/'
  | 'orders/'
  | 'track/'
  | `orders/${string}/`
  | `orders/${string}/placed/`
  | `orders/${string}/complaint/`
  | 'complaints/'
  | `complaints/${string}/`
  | 'charity/'
  | `charity/${string}/`
  | 'charity/contributions/'
  | 'charity/result/'
  | 'stories/'
  | 'stories/new/'
  | `stores/${string}/`
  | 'dishes/'
  | 'adha/'
  | 'notifications/'
  | 'occasions/'
  | 'occasions/new/'
  | 'occasions/requests/'
  | `occasions/${string}/`
  | 'visits/'
  | `visits/${string}/`
  | 'visits/result/'
  | 'visits/my/'
  | `visits/my/${string}/`
  | 'animals/'
  | 'animals/result/'
  | `animals/${string}/`
  | `animals/${string}/schedule/`;

export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);
export const url = (lang: Locale, path: PagePath = '') => `/${lang}/${path}`;

// Partners apply and sign in on the dashboard. A test site sets its own dashboard when it is built.
const DASHBOARD_URL = process.env.NEXT_PUBLIC_DASHBOARD_ORIGIN || 'https://dashboard.jazla-sa.com';
export const partnerApplyUrl = (lang: Locale) => `${DASHBOARD_URL}/${lang}/vendor/apply`;
export const partnerSignInUrl = (lang: Locale) => `${DASHBOARD_URL}/${lang}/login?panel=vendor`;
