import type { Locale } from '@/site';

// The public catalog, read in the browser when a page opens, so a change in the dashboard shows without a rebuild.
// Same origin: Caddy forwards GET /v1/public/* to the API (deploy/production/Caddyfile); `next dev` rewrites it.
const API = '/v1/public';

export type Text = { ar: string; en: string };
export type Category = { id: string; name: Text };
export type Card = { id: string; name: Text; isAvailable: boolean; minPriceHalalas: number | null; coverUrl: string | null };
export type Page<T> = { items: T[]; nextCursor: string | null };
export type Packaging = 'trays' | 'bags' | 'vacuum' | 'none';
export type Product = {
  id: string;
  name: Text;
  description: { ar: string | null; en: string | null };
  vendor: { name: Text | null };
  category: { id: string; name: Text | null };
  isAvailable: boolean;
  images: { url: string }[];
  sizes: { id: string; approxWeightGrams: number | null; priceHalalas: number; tag: Text | null; isAvailable: boolean }[];
  cuttings: { cuttingStyleId: string; name: Text | null; extraPriceHalalas: number }[];
  packagings: { packaging: Packaging; extraPriceHalalas: number }[];
  exclusions: { id: string; name: Text | null }[];
};

export class NotFoundError extends Error {}

export async function catalog<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API}${path}`, { signal, headers: { accept: 'application/json' } });
  if (res.status === 404 || res.status === 400) throw new NotFoundError(); // 400: an id that is not one
  if (!res.ok) throw new Error(`catalog ${res.status}`);
  return (await res.json()) as T;
}

export const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

/** The text in the page's language; the Arabic one when the other is missing. */
export const text = (t: { ar: string | null; en: string | null } | null | undefined, lang: Locale) => (t ? t[lang] || t.ar || '' : '');

// Halalas (VAT included) as the dashboard and the app write amounts: «1,180 ر.س» / «SAR 1,180», halalas only when there are some.
export function sar(halalas: number, lang: Locale) {
  const v = (halalas / 100).toLocaleString('en-US', { minimumFractionDigits: halalas % 100 ? 2 : 0, maximumFractionDigits: 2 });
  return lang === 'en' ? `SAR ${v}` : `${v} ر.س`;
}

export function weight(grams: number, units: { kg: string; g: string }) {
  const n = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });
  return grams >= 1000 ? `${n(grams / 1000)} ${units.kg}` : `${n(grams)} ${units.g}`;
}

/** The language link of the header keeps ?id=, ?category= and ?q=, so switching language stays on the same product. */
export function keepQueryOnLangSwitch() {
  document.querySelectorAll<HTMLAnchorElement>('a[data-lang-switch]').forEach((a) => {
    a.search = window.location.search;
  });
}
