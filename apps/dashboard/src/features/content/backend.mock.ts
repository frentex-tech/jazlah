// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Two banners (one
// live, one scheduled), one pop-up and the terms page; an admin access token ending in «-limited» is PERMISSION_DENIED.
// Images must be confirmed `cms.image` uploads of the mock storage, as the API checks.
import { mockVendors } from '@/features/admin-vendors/backend.mock';
import { mock as catalog } from '@/features/catalog/backend.mock';
import { mockMedia } from '@/features/vendor-onboarding/backend.mock';
import type { ApiResult } from '@/lib/auth/panel-session';
import type { ContentBackend } from './backend';
import type { Banner, Link, LinkTarget, Page, Popup } from './types';

const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const notFound = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const limited = (token: string) => token.endsWith('-limited');
const ok = <T,>(data: T): ApiResult<T> => ({ ok: true, data });
const PICTURE = '/login/vendor.jpg'; // placeholder, as the other mocks
const now = () => Date.now();
const live = (x: { isActive: boolean; startsAt: string | null; endsAt: string | null }) =>
  x.isActive && (!x.startsAt || Date.parse(x.startsAt) <= now()) && (!x.endsAt || Date.parse(x.endsAt) > now());
const linkOut = (l: Link | null | undefined): Banner['link'] => (l ? { kind: l.kind, id: l.id ?? null, url: l.url ?? null } : null);

type State = { banners: Banner[]; popups: Popup[]; pages: Page[] };
const g = globalThis as { __content?: State };
function seed(): State {
  const day = 86_400_000;
  const at = (ms: number) => new Date(now() + ms).toISOString();
  const banner = (n: number, over: Partial<Banner>): Banner => ({
    id: `c1000000-0000-4000-8000-00000000000${n}`, imageArId: `c2000000-0000-4000-8000-00000000000${n}`, imageEnId: `c3000000-0000-4000-8000-00000000000${n}`,
    imageArUrl: PICTURE, imageEnUrl: PICTURE, phoneImageArId: null, phoneImageEnId: null, phoneImageArUrl: null, phoneImageEnUrl: null, link: null, startsAt: null, endsAt: null, sortOrder: n - 1, isActive: true, isLive: true, createdAt: at(-n * day), ...over,
  });
  return {
    banners: [
      banner(1, { link: { kind: 'occasions', id: null, url: null } }),
      banner(2, { link: { kind: 'url', id: null, url: 'https://jazla-sa.com/ar/eid/' }, startsAt: at(2 * day), endsAt: at(9 * day) }),
    ],
    popups: [{
      id: 'c4000000-0000-4000-8000-000000000001', titleAr: 'خصم الطلب الأول', titleEn: 'First order discount', bodyAr: 'خصم 10% على طلبك الأول من أي متجر.', bodyEn: '10% off your first order from any store.',
      imageId: null, imageUrl: null, link: { kind: 'feed', id: null, url: null }, frequency: 'once', audience: 'new', startsAt: null, endsAt: null, isActive: true, isLive: true, createdAt: at(-day),
    }],
    pages: [{ slug: 'terms', contentAr: '# الشروط والأحكام\n\nباستخدامك تطبيق **جزلة** فإنك توافق على هذه الشروط.\n\n- الأسعار تشمل الضريبة.\n- يُلغى الطلب قبل الذبح مجانًا.', contentEn: '# Terms\n\nBy using **Jazlah** you accept these terms.', version: 3, updatedAt: at(-3 * day) }],
  };
}
const state = () => (g.__content ??= seed());
const fresh = <T extends { isActive: boolean; startsAt: string | null; endsAt: string | null; isLive: boolean }>(x: T): T => ({ ...x, isLive: live(x) });

/** MEDIA_NOT_FOUND / MEDIA_NOT_READY for an image that is not a confirmed `cms.image`, else its URL. */
function image(id: string): ApiResult<string> {
  const m = mockMedia.ready(id);
  if (!m || m.purpose !== 'cms.image') return { ok: false, code: 'MEDIA_NOT_FOUND', status: 404, details: { mediaId: id } };
  return m.url ? ok(m.url) : { ok: false, code: 'MEDIA_NOT_READY', status: 409, details: { mediaId: id } };
}
/** The API's window rule: `endsAt` after `startsAt`. */
const badWindow = (s: string | null, e: string | null) => (s && e && Date.parse(e) <= Date.parse(s) ? { ok: false as const, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'endsAt', constraints: ['afterStartsAt'] }] } : null);
const isSeed = (id: string) => id.startsWith('c2') || id.startsWith('c3');

/** The API's link targets from the catalog and stores mocks, with whether a customer can open each. */
function targetsOf(type: 'product' | 'category' | 'store'): { t: LinkTarget; open: boolean }[] {
  const plain = (x: { id: string; name: LinkTarget['name'] }) => ({ id: x.id, name: x.name, vendorName: null });
  if (type === 'store') return [...mockVendors.values()].map((v) => ({ t: plain(v), open: v.status === 'active' }));
  if (type === 'category') return catalog.items.categories.map((c) => ({ t: plain(c), open: c.isActive }));
  return [...catalog.products.values()].map((p) => {
    const v = mockVendors.get(p.vendorId);
    return { t: { id: p.id, name: p.name, vendorName: v?.name ?? null }, open: p.status === 'published' && v?.status === 'active' };
  });
}

export const mockContent: ContentBackend = {
  async banners(token) {
    if (limited(token)) return denied;
    return ok({ items: [...state().banners].sort((a, b) => a.sortOrder - b.sortOrder).map(fresh) });
  },
  async createBanner(token, _l, body) {
    if (limited(token)) return denied;
    const ar = image(body.imageArId);
    const en = image(body.imageEnId);
    if (!ar.ok) return ar;
    if (!en.ok) return en;
    const phoneAr = body.phoneImageArId ? image(body.phoneImageArId) : ok(null);
    const phoneEn = body.phoneImageEnId ? image(body.phoneImageEnId) : ok(null);
    if (!phoneAr.ok) return phoneAr;
    if (!phoneEn.ok) return phoneEn;
    const w = badWindow(body.startsAt ?? null, body.endsAt ?? null);
    if (w) return w;
    const b: Banner = {
      id: crypto.randomUUID(), imageArId: body.imageArId, imageEnId: body.imageEnId, imageArUrl: ar.data, imageEnUrl: en.data,
      phoneImageArId: body.phoneImageArId ?? null, phoneImageEnId: body.phoneImageEnId ?? null, phoneImageArUrl: phoneAr.data, phoneImageEnUrl: phoneEn.data, link: linkOut(body.link),
      startsAt: body.startsAt ?? null, endsAt: body.endsAt ?? null, sortOrder: body.sortOrder, isActive: body.isActive, isLive: false, createdAt: new Date().toISOString(),
    };
    state().banners.push(b);
    return ok(fresh(b));
  },
  async updateBanner(token, _l, id, body) {
    if (limited(token)) return denied;
    const b = state().banners.find((x) => x.id === id);
    if (!b) return notFound;
    const next = { ...b };
    for (const side of ['Ar', 'En'] as const) {
      const key = `image${side}Id` as const;
      if (body[key] && body[key] !== b[key]) {
        const r = isSeed(body[key]!) ? ok(PICTURE) : image(body[key]!);
        if (!r.ok) return r;
        Object.assign(next, { [key]: body[key], [`image${side}Url`]: r.data });
      }
      const phone = body[`phoneImage${side}Id`];
      if (phone !== undefined && phone !== b[`phoneImage${side}Id`]) {
        const r = phone ? image(phone) : ok(null);
        if (!r.ok) return r;
        Object.assign(next, { [`phoneImage${side}Id`]: phone, [`phoneImage${side}Url`]: r.data });
      }
    }
    if (body.link !== undefined) next.link = linkOut(body.link);
    if (body.startsAt !== undefined) next.startsAt = body.startsAt;
    if (body.endsAt !== undefined) next.endsAt = body.endsAt;
    const w = badWindow(next.startsAt, next.endsAt);
    if (w) return w;
    Object.assign(b, next, { sortOrder: body.sortOrder, isActive: body.isActive });
    return ok(fresh(b));
  },
  async deleteBanner(token, _l, id) {
    if (limited(token)) return denied;
    const s = state();
    if (!s.banners.some((x) => x.id === id)) return notFound;
    s.banners = s.banners.filter((x) => x.id !== id);
    return { ok: true, data: null, status: 204 };
  },
  async popups(token) {
    if (limited(token)) return denied;
    return ok({ items: [...state().popups].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(fresh) });
  },
  async createPopup(token, _l, body) {
    if (limited(token)) return denied;
    const img = body.imageId ? image(body.imageId) : null;
    if (img && !img.ok) return img;
    const w = badWindow(body.startsAt ?? null, body.endsAt ?? null);
    if (w) return w;
    const p: Popup = {
      id: crypto.randomUUID(), titleAr: body.titleAr, titleEn: body.titleEn, bodyAr: body.bodyAr, bodyEn: body.bodyEn, imageId: body.imageId ?? null, imageUrl: img?.ok ? img.data : null,
      link: linkOut(body.link), frequency: body.frequency ?? 'once', audience: body.audience ?? 'all', startsAt: body.startsAt ?? null, endsAt: body.endsAt ?? null,
      isActive: body.isActive, isLive: false, createdAt: new Date().toISOString(),
    };
    state().popups.push(p);
    return ok(fresh(p));
  },
  async updatePopup(token, _l, id, body) {
    if (limited(token)) return denied;
    const p = state().popups.find((x) => x.id === id);
    if (!p) return notFound;
    const next: Popup = { ...p };
    if (body.imageId !== undefined && body.imageId !== p.imageId) {
      const img = body.imageId ? image(body.imageId) : null;
      if (img && !img.ok) return img;
      Object.assign(next, { imageId: body.imageId, imageUrl: img?.ok ? img.data : null });
    }
    for (const k of ['titleAr', 'titleEn', 'bodyAr', 'bodyEn', 'frequency', 'audience', 'startsAt', 'endsAt'] as const) if (body[k] !== undefined) Object.assign(next, { [k]: body[k] });
    if (body.link !== undefined) next.link = linkOut(body.link);
    const w = badWindow(next.startsAt, next.endsAt);
    if (w) return w;
    Object.assign(p, next, { isActive: body.isActive });
    return ok(fresh(p));
  },
  async deletePopup(token, _l, id) {
    if (limited(token)) return denied;
    const s = state();
    if (!s.popups.some((x) => x.id === id)) return notFound;
    s.popups = s.popups.filter((x) => x.id !== id);
    return { ok: true, data: null, status: 204 };
  },
  async pages(token) {
    if (limited(token)) return denied;
    return ok({ items: state().pages });
  },
  async putPage(token, _l, slug, body) {
    if (limited(token)) return denied;
    const s = state();
    const old = s.pages.find((p) => p.slug === slug);
    const page: Page = { slug, contentAr: body.contentAr, contentEn: body.contentEn, version: (old?.version ?? 0) + 1, updatedAt: new Date().toISOString() };
    s.pages = [...s.pages.filter((p) => p.slug !== slug), page];
    return ok(page);
  },
  async linkTargets(token, _l, type, q, ids) {
    if (limited(token)) return denied;
    const all = targetsOf(type);
    if (ids) return ok({ items: all.filter((x) => ids.includes(x.t.id)).map((x) => x.t) });
    const has = (t: LinkTarget) => !q || t.name.ar.includes(q) || t.name.en.toLowerCase().includes(q.toLowerCase());
    return ok({ items: all.filter((x) => x.open && has(x.t)).map((x) => x.t).slice(0, 20) });
  },
};
