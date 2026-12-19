// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts, so a production
// build leaves it out. Four pending stories and one of each reviewed state; reviewing twice is STORY_ALREADY_REVIEWED.
import { mockVendors } from '@/features/admin-vendors/backend.mock';
import type { StoriesBackend } from './backend';
import type { Story } from './types';

const PEOPLE = [['أم فهد', 'مفطح العزيمة وصل طازج'], ['خالد العتيبي', 'شوي الاستراحة'], ['نورة القحطاني', 'بوكس المندي يكفي ونزيد'], ['ريم الدوسري', 'ريش على الفحم'], ['سعد', null], ['هند', 'الصورة غير واضحة']] as const;

function seed(): Map<string, Story> {
  const vendors = [...mockVendors.values()];
  return new Map(
    PEOPLE.map(([authorName, caption], i) => {
      const id = `5a000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;
      const v = vendors[i % vendors.length]!;
      const status = i < 4 ? 'pending' : i === 4 ? 'approved' : 'rejected';
      const story: Story = {
        id, mediaKind: 'photo', mediaUrl: i % 2 ? '/login/vendor.jpg' : '/login/admin.jpg', durationMs: null, authorType: 'customer', authorName, caption, link: null,
        vendor: { id: v.id, name: v.name, logoUrl: null }, createdAt: new Date(Date.now() - (i + 1) * 3_600_000).toISOString(),
        publishedAt: null, expiresAt: null, viewCount: 0,
        status, orderId: i === 3 ? null : crypto.randomUUID(), orderNumber: i === 3 ? null : `JZ-261130-04${80 + i}`,
        rejectionReason: status === 'rejected' ? 'الصورة غير واضحة' : null, reviewedAt: status === 'pending' ? null : new Date().toISOString(),
      };
      return [id, story];
    }),
  );
}

const stories = seed();
const review = (id: string, next: Partial<Story>) => {
  const s = stories.get(id);
  if (!s) return { ok: false as const, code: 'NOT_FOUND', status: 404 };
  if (s.status !== 'pending') return { ok: false as const, code: 'STORY_ALREADY_REVIEWED', status: 409 };
  const out = { ...s, ...next, reviewedAt: new Date().toISOString() };
  stories.set(id, out);
  return { ok: true as const, data: out };
};

export const mockStories: StoriesBackend & { __stories: true } = {
  __stories: true,
  async list(token, _l, { status }) {
    if (token.endsWith('-limited')) return { ok: false, code: 'PERMISSION_DENIED', status: 403 };
    return { ok: true, data: { items: [...stories.values()].filter((s) => s.status === status).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), nextCursor: null } };
  },
  async approve(_t, _l, id) {
    return review(id, { status: 'approved' });
  },
  async reject(_t, _l, id, reason) {
    return review(id, { status: 'rejected', rejectionReason: reason });
  },
};
