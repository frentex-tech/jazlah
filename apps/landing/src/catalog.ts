import type { Locale } from '@/site';
import type { components } from '@jazlah/api-client';

type Schema = components['schemas'];
export type Categories = Schema['PublicCategoryListResponseDto'];
export type Category = Categories['items'][number];
export type Vendors = Schema['PublicVendorPageResponseDto'];
export type Vendor = Vendors['items'][number];
export type ClientSettings = Schema['ClientSettingsResponseDto'];
export type CardPage = Schema['ProductCardPageResponseDto'];
export type Card = CardPage['items'][number];
export type Product = Schema['PublicProductResponseDto'];
export class NotFoundError extends Error {}

export async function catalog<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`/bff/catalog${path}`, { signal, headers: { accept: 'application/json' } });
  if (res.status === 404 || res.status === 400) throw new NotFoundError(); // 400: an id that is not one
  if (!res.ok) throw new Error(`catalog ${res.status}`);
  return (await res.json()) as T;
}

export const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

/** The text in the page's language; the Arabic one when the other is missing. */
export const text = (t: Product['description'] | null | undefined, lang: Locale) => (t ? t[lang] || t.ar || '' : '');

/** The language link of the header keeps ?id=, ?category= and ?q=, so switching language stays on the same product. */
export function keepQueryOnLangSwitch() {
  document.querySelectorAll<HTMLAnchorElement>('a[data-lang-switch]').forEach((a) => {
    a.search = window.location.search;
  });
}
