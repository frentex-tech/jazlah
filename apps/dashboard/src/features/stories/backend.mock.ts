// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts, so a production
// build leaves it out. Four pending customer stories, one of each reviewed state, and a live store offer; reviewing twice
// is STORY_ALREADY_REVIEWED, hiding what is not published STORY_NOT_PUBLISHED. «-limited» tokens are PERMISSION_DENIED.
import { mockVendors } from '@/features/admin-vendors/backend.mock';
import { mockFlags } from '@/features/flags/backend.mock';
import { mockMedia, mockProfileId } from '@/features/vendor-onboarding/backend.mock';
import type { ApiResult } from '@/lib/auth/panel-session';
import type { StoriesBackend, VendorStoriesBackend } from './backend';
import type { Story, StorySettings } from './types';

const PEOPLE = [['أم فهد', 'مفطح العزيمة وصل طازج'], ['خالد العتيبي', 'شوي الاستراحة'], ['نورة القحطاني', 'بوكس المندي يكفي ونزيد'], ['ريم الدوسري', 'ريش على الفحم'], ['سعد', null], ['هند', 'الصورة غير واضحة'], ['مها', 'نعيمي العيد']] as const;
const HOUR = 3_600_000;
const g = globalThis as { __stories?: { stories: Map<string, Story>; settings: StorySettings } };

function seed() {
  const vendors = [...mockVendors.values()];
  const stories = new Map<string, Story>(
    PEOPLE.map(([authorName, caption], i) => {
      const id = `5a000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;
      const v = vendors[i % vendors.length]!;
      const status = i < 4 ? 'pending' : i === 4 ? 'approved' : i === 5 ? 'rejected' : 'hidden';
      const published = status === 'approved' || status === 'hidden' ? new Date(Date.now() - (i + 1) * HOUR).toISOString() : null;
      const story: Story = {
        id, mediaKind: 'photo', mediaUrl: i % 2 ? '/login/vendor.jpg' : '/login/admin.jpg', durationMs: null, authorType: 'customer', authorName, caption, link: null,
        vendor: { id: v.id, name: v.name, logoUrl: null }, createdAt: new Date(Date.now() - (i + 1) * HOUR).toISOString(), publishedAt: published,
        expiresAt: published && new Date(Date.parse(published) + 24 * HOUR).toISOString(),
        status, isExpired: false, orderId: i === 3 ? null : crypto.randomUUID(), orderNumber: i === 3 ? null : `JZ-261130-04${80 + i}`,
        rejectionReason: status === 'rejected' ? 'الصورة غير واضحة' : status === 'hidden' ? 'تعليق مسيء في النص' : null, viewCount: published ? 120 + i * 37 : 0,
        reviewedAt: status === 'pending' ? null : new Date().toISOString(),
      };
      return [id, story];
    }),
  );
  const falah = vendors.find((v) => v.name.en === 'Al Falah Butchery')!;
  const offer = new Date(Date.now() - 2 * HOUR).toISOString();
  stories.set('5a000000-0000-4000-8000-000000000099', {
    id: '5a000000-0000-4000-8000-000000000099', mediaKind: 'video', mediaUrl: '/login/vendor.jpg', durationMs: 18_000, authorType: 'vendor', authorName: falah.name.ar, caption: 'خصم 15% على النعيمي حتى الجمعة',
    link: { kind: 'store', id: falah.id }, vendor: { id: falah.id, name: falah.name, logoUrl: null }, createdAt: offer, publishedAt: offer, expiresAt: new Date(Date.parse(offer) + 24 * HOUR).toISOString(),
    status: 'approved', isExpired: false, orderId: null, orderNumber: null, rejectionReason: null, viewCount: 842, reviewedAt: null,
  });
  // An offer published two days ago: past its 24 hours, so «منتهية» (A-16).
  const old = new Date(Date.now() - 48 * HOUR).toISOString();
  stories.set('5a000000-0000-4000-8000-000000000098', {
    ...stories.get('5a000000-0000-4000-8000-000000000099')!, id: '5a000000-0000-4000-8000-000000000098', caption: 'عرض نهاية الأسبوع على الحاشي',
    createdAt: old, publishedAt: old, expiresAt: new Date(Date.parse(old) + 24 * HOUR).toISOString(), viewCount: 1310,
  });
  return { stories, settings: { moderation: 'pre', visibilityHours: 24 } as StorySettings };
}

const state = (g.__stories ??= seed());
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const limited = (token: string) => token.endsWith('-limited');
const ok = <T>(data: T): ApiResult<T> => ({ ok: true, data });
const PAGE = 8;

function decide(token: string, id: string, from: Story['status'], code: string, next: Partial<Story>): ApiResult<Story> {
  if (limited(token)) return denied;
  const s = state.stories.get(id);
  if (!s) return { ok: false, code: 'NOT_FOUND', status: 404 };
  if (s.status !== from) return { ok: false, code, status: 409 };
  const out = { ...s, ...next, reviewedAt: new Date().toISOString() };
  state.stories.set(id, out);
  return ok(out);
}
const published = () => {
  const now = Date.now();
  return { publishedAt: new Date(now).toISOString(), expiresAt: new Date(now + state.settings.visibilityHours * HOUR).toISOString() };
};

// As the API (A-16): an approved story past its time is «expired», out of «approved» and its count.
const ended = (s: Story) => !!s.expiresAt && Date.parse(s.expiresAt) <= Date.now();

export const mockStories: StoriesBackend = {
  async list(token, _l, { status, authorType, cursor }) {
    if (limited(token)) return denied;
    const shown = (s: Story) => (status === 'expired' ? s.status === 'approved' && ended(s) : s.status === status && !(status === 'approved' && ended(s)));
    const all = [...state.stories.values()].filter((s) => shown(s) && (!authorType || s.authorType === authorType)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const start = Number(cursor ?? 0);
    const items = all.slice(start, start + PAGE).map((s) => ({ ...s, isExpired: s.status === 'approved' && ended(s) }));
    return ok({ items, nextCursor: start + PAGE < all.length ? String(start + PAGE) : null });
  },
  async counts(token) {
    if (limited(token)) return denied;
    const n = (s: Story['status']) => [...state.stories.values()].filter((x) => x.status === s && !(s === 'approved' && ended(x))).length;
    const expired = [...state.stories.values()].filter((x) => x.status === 'approved' && ended(x)).length;
    const week = Date.now() - 7 * 24 * HOUR;
    const published = [...state.stories.values()].filter((x) => x.publishedAt && Date.parse(x.publishedAt) >= week).length;
    return ok({ pending: n('pending'), approved: n('approved'), expired, rejected: n('rejected'), hidden: n('hidden'), publishedThisWeek: published, avgReviewMinutes: 18, pointsAwarded: 3200 });
  },
  async create(token, _l, body) {
    if (limited(token)) return denied;
    const flags = await mockFlags.flags('');
    if (!flags.ok || !flags.data.vendorStories) return { ok: false, code: 'FEATURE_DISABLED', status: 403 };
    const media = mockMedia.ready(body.mediaId);
    if (!media || media.purpose !== 'stories.media') return { ok: false, code: 'MEDIA_NOT_FOUND', status: 404 };
    if (!media.url) return { ok: false, code: 'MEDIA_NOT_READY', status: 409 };
    const id = crypto.randomUUID();
    const video = media.contentType.startsWith('video/');
    const story: Story = {
      id, mediaKind: video ? 'video' : 'photo', mediaUrl: media.url, durationMs: video ? 15_000 : null, authorType: 'platform', authorName: 'جزلة', caption: body.caption?.trim() || null, link: body.link ?? null,
      vendor: null, createdAt: new Date().toISOString(), ...published(), status: 'approved', isExpired: false, orderId: null, orderNumber: null, rejectionReason: null, viewCount: 0, reviewedAt: null,
    };
    state.stories.set(id, story);
    return ok(story);
  },
  async approve(token, _l, id) {
    return decide(token, id, 'pending', 'STORY_ALREADY_REVIEWED', { status: 'approved', ...published() });
  },
  async reject(token, _l, id, reason) {
    return decide(token, id, 'pending', 'STORY_ALREADY_REVIEWED', { status: 'rejected', rejectionReason: reason });
  },
  async hide(token, _l, id, reason) {
    return decide(token, id, 'approved', 'STORY_NOT_PUBLISHED', { status: 'hidden', rejectionReason: reason });
  },
  async settings(token) {
    return limited(token) ? denied : ok({ ...state.settings });
  },
  async saveSettings(token, _l, body) {
    if (limited(token)) return denied;
    state.settings = { ...body };
    return ok({ ...state.settings });
  },
};

/** The store's side: the vendor session is «مجازر الفلاح»; a new story follows the review mode. */
const falah = () => [...mockVendors.values()].find((v) => v.name.en === 'Al Falah Butchery')!;
export const mockVendorStories: VendorStoriesBackend = {
  async list(token, _l, { cursor }) {
    if (limited(token)) return denied;
    const own = [...state.stories.values()].filter((s) => s.authorType === 'vendor' && s.vendor?.id === falah().id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const start = Number(cursor ?? 0);
    return ok({ items: own.slice(start, start + PAGE), nextCursor: start + PAGE < own.length ? String(start + PAGE) : null });
  },
  async create(token, _l, body) {
    if (limited(token)) return denied;
    const flags = await mockFlags.flags('');
    if (!flags.ok || !flags.data.vendorStories) return { ok: false, code: 'FEATURE_DISABLED', status: 403 };
    const media = mockMedia.ready(body.mediaId);
    if (!media || media.purpose !== 'stories.media') return { ok: false, code: 'MEDIA_NOT_FOUND', status: 404 };
    if (!media.url) return { ok: false, code: 'MEDIA_NOT_READY', status: 409 };
    const v = falah();
    if (body.link && body.link.kind === 'store' && body.link.id !== mockProfileId()) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'link.id', constraints: ['ownProductOrStore'] }] };
    const video = media.contentType.startsWith('video/');
    const pre = state.settings.moderation === 'pre';
    const story: Story = {
      id: crypto.randomUUID(), mediaKind: video ? 'video' : 'photo', mediaUrl: media.url, durationMs: video ? 15_000 : null, authorType: 'vendor', authorName: v.name.ar,
      caption: body.caption?.trim() || null, link: body.link ?? null, vendor: { id: v.id, name: v.name, logoUrl: null }, createdAt: new Date().toISOString(),
      ...(pre ? { publishedAt: null, expiresAt: null } : published()), status: pre ? 'pending' : 'approved', isExpired: false, orderId: null, orderNumber: null, rejectionReason: null, viewCount: 0, reviewedAt: null,
    };
    state.stories.set(story.id, story);
    return ok(story);
  },
};
