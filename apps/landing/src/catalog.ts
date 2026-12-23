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
export type StoryGroups = Schema['StoryGroupsResponseDto'];
export type StoryGroup = StoryGroups['items'][number];
export type Banners = Schema['PublicBannerListResponseDto'];
export type Banner = Banners['items'][number];
export type ReviewPage = Schema['ReviewPageResponseDto'];
export type Review = Schema['ReviewResponseDto'];
export type RatingSummary = Schema['RatingSummaryResponseDto'];
export type CmsPage = Schema['PageResponseDto'];
export type CmsPageSlug = CmsPage['slug'];

export class CatalogError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly retryAfter?: string | null;

  constructor(status: number, code?: string, retryAfter?: string | null) {
    super(`catalog ${status}${code ? ` (${code})` : ''}`);
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export class NotFoundError extends CatalogError {
  constructor(status = 404, code?: string) {
    super(status, code);
  }
}

export async function catalog<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`/bff/catalog${path}`, { signal, headers: { accept: 'application/json' } });
  if (!res.ok) {
    const body: { code?: string } | null = await res.json().catch(() => null); // a proxy may answer without JSON
    if (res.status === 404 || res.status === 400) throw new NotFoundError(res.status, body?.code); // 400: an id that is not one
    throw new CatalogError(res.status, body?.code, res.headers.get('Retry-After'));
  }
  return (await res.json()) as T;
}

export const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

/** The text in the page's language; the Arabic one when the other is missing. */
export const text = (t: Product['description'] | null | undefined, lang: Locale) => (t ? t[lang] || t.ar || '' : '');

type Named = Pick<Category, 'id' | 'name'>;
const slugOf = (c: Named) => (c.name.en ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || c.id;

/** The category an address names: by its English name, or by its id. */
export const findCategory = <T extends Named>(all: readonly T[], slug: string): T | undefined =>
  all.find((c) => slugOf(c) === slug) ?? all.find((c) => c.id === slug);

/** A readable address such as `categories/lamb/`. A second category with the same name keeps its id. */
export function categoryPath(category: Named, all: readonly Named[] = [category]): `categories/${string}/` {
  const slug = slugOf(category);
  return `categories/${findCategory(all, slug)?.id === category.id ? slug : category.id}/`;
}
