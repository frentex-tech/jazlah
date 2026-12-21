// Content (CMS-DSH-1): home banners, app pop-ups and static pages, as the generated client types them (CMS-API-1 #624).
// Plain TS: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';

export type Banner = Schemas['BannerResponseDto'];
export type BannerList = Schemas['BannerListResponseDto'];
export type BannerInput = Schemas['CreateBannerDto'];
export type BannerPatch = Schemas['UpdateBannerDto'];
export type Popup = Schemas['PopupResponseDto'];
export type PopupList = Schemas['PopupListResponseDto'];
export type PopupInput = Schemas['CreatePopupDto'];
export type PopupPatch = Schemas['UpdatePopupDto'];
export type Page = Schemas['PageResponseDto'];
export type PageList = Schemas['PageListResponseDto'];
export type PageInput = Schemas['UpdatePageDto'];
export type Link = Schemas['CmsLinkDto'];
export type LinkKind = Link['kind'];
export type LinkTarget = Schemas['LinkTargetResponseDto'];
export type LinkTargetList = Schemas['LinkTargetListResponseDto'];

export const LINK_KINDS = ['product', 'category', 'store', 'url', 'occasions', 'visits', 'feed'] as const satisfies readonly LinkKind[];
/** The kinds that point at one product, category or store (`id`). */
export const TARGET_KINDS = ['product', 'category', 'store'] as const;
export const FREQUENCIES = ['once', 'daily', 'every_open'] as const satisfies readonly Popup['frequency'][];
export const AUDIENCES = ['all', 'new'] as const satisfies readonly Popup['audience'][];
export const SLUGS = ['terms', 'privacy', 'faq', 'about'] as const satisfies readonly Page['slug'][];
export const TITLE_MAX = 80;
export const BODY_MAX = 500;
export const PAGE_MAX = 50_000;
export const CMS_IMAGES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** A link as the form holds it: a kind, and the id or url that kind needs ('' when none). */
export type LinkDraft = { kind: LinkKind | ''; target: string };
export const linkDraftOf = (l: Banner['link']): LinkDraft => (l ? { kind: l.kind, target: l.id ?? l.url ?? '' } : { kind: '', target: '' });
/** What the API takes for a draft: null without a kind; `id` or `url` only with the kinds that need them. */
export function linkOf(d: LinkDraft): Link | null {
  if (!d.kind) return null;
  if ((TARGET_KINDS as readonly string[]).includes(d.kind)) return { kind: d.kind, id: d.target };
  return d.kind === 'url' ? { kind: 'url', url: d.target.trim() } : { kind: d.kind };
}
/** Why a draft link cannot be sent, or null. */
export function linkError(d: LinkDraft): 'target' | 'url' | null {
  if (!d.kind || !['product', 'category', 'store', 'url'].includes(d.kind)) return null;
  if (d.kind !== 'url') return d.target ? null : 'target';
  try {
    return new URL(d.target.trim()).protocol === 'https:' ? null : 'url';
  } catch {
    return 'url';
  }
}

/** The new order of `ids` after moving `id` to `to` (0-based); the API stores it as each banner's `sortOrder`. */
export function moved(ids: string[], id: string, to: number): string[] {
  const rest = ids.filter((x) => x !== id);
  const at = Math.max(0, Math.min(to, rest.length));
  return [...rest.slice(0, at), id, ...rest.slice(at)];
}

/** Whether `startsAt`..`endsAt` (Riyadh `YYYY-MM-DDTHH:mm`, '' for none) is in order. */
export const windowOk = (startsAt: string, endsAt: string) => !startsAt || !endsAt || endsAt > startsAt;
