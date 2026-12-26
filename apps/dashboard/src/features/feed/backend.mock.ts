// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. The seeds are
// the contract's JSON (contract.mock.ts) plus the Figma rows of 53-FED-DES-1. While the `feed` flag is off (every flag
// starts off) everything but the types and the settings answers 404 FEATURE_DISABLED; the transcript also needs `chat`
// (§2). An admin access token ending in «-limited» is answered PERMISSION_DENIED (area `feed`, or `settings`).
import { createTranslator } from 'next-intl';
import type { ApiResult } from '@/lib/auth/panel-session';
import ar from '../../../messages/ar.json';
import { mockFlags } from '../flags/backend.mock';
import type { FeedBackend } from './backend';
import { APPLICATION, APPLICATION_REJECTED, FEED_SETTINGS, FEED_TYPE, LISTING_REMOVED, LISTING_ROW, REPORT, REQUEST, SEEDED_TYPES, TRANSCRIPT } from './contract.mock';
import { isLive, postAllowedActions, reportAllowedActions, reportMatches, reportStatusAfter, restoredStatus, riyadhDay } from './rules.mock';
import {
  type BanState, type BuyRequest, type FeedSettings, type FeedT, type FeedType, type Listing, type ListingCounts, type ListingRow, type Person, type RemoveBody, type Report,
  type ReportContext, type ReportCounts, type ReportRow, type RequestCounts, type RequestRow, type SellerApplication, type SellerApplicationCounts, type TranscriptMessage, type Unit, requestTitle,
} from './types';

// ——— The seeds ———

const ADMIN = APPLICATION_REJECTED.decidedBy!;
const MIN = 60_000;
const H = 60 * MIN;
const D = 24 * H;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const plus = (iso: string, ms: number) => new Date(new Date(iso).getTime() + ms).toISOString();
/** Readable fixed ids: `a1000000-…-000000000003` is listing 3 (prefixes: a1 listing, b1 request, c1 report, d1 application, e1 user, f1 conversation, a7 type). */
const uid = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** «الأحد» in Figma: the last Sunday (Riyadh) at least two days back. */
const lastSunday = () => {
  const back = new Date(Date.now() + 3 * H).getUTCDay();
  return ago((back < 2 ? back + 7 : back) * D);
};

// Placeholders, as the other mocks: own-origin files, so the test build's CSP (img-src 'self') shows them.
const PHOTO = ['/login/vendor.jpg', '/login/admin.jpg'] as const;
const CITY = { kharj: 'الخرج', riyadh: 'الرياض', buraydah: 'بريدة', ahsa: 'الأحساء', hail: 'حائل' };
/** The API builds a buy request's report `context.title` in Arabic (§5.4); the mock uses the dashboard's own messages. */
const titleAr = createTranslator({ locale: 'ar', messages: { feed: ar.feed }, namespace: 'feed' }) as unknown as FeedT;

type User = Person & { phone: string; isFeedSeller: boolean; city: string; ban: { at: string; reason: string; by: Person; reportId: string | null } | null };
type State = { users: User[]; types: Omit<FeedType, 'activeListingsCount'>[]; applications: SellerApplication[]; listings: Listing[]; requests: BuyRequest[]; reports: Report[]; settings: FeedSettings };
const g = globalThis as { __feed?: State };

function seed(): State {
  const user = (id: string, name: string | null, phone: string, isFeedSeller: boolean, city: string, ban: User['ban'] = null): User => ({ id, name, phone, isFeedSeller, city, ban });
  // The contract's sections reuse ids under other names (2b3c4d5e… is «مؤسسة السهل» in the report and ban, «سلطان
  // القحطاني» in the application; 4d5e6f70… is «سلطان» as reporter, «منصور الحربي» as request owner): one account each here,
  // the posts and applications keep the contract's names.
  const sahl = user(REPORT.reportedUser.id, REPORT.reportedUser.name, APPLICATION.applicant.phone!, false, CITY.ahsa);
  const sultan = user(REPORT.reporter.id, REPORT.reporter.name, '+966500000002', true, CITY.buraydah);
  const palms = user(uid('e1000000', 3), 'مزارع النخيل للأعلاف', '+966500000003', true, CITY.riyadh);
  const shammari = user(uid('e1000000', 4), 'عبدالله الشمري', '+966500000004', true, CITY.hail);
  const fahad = user(uid('e1000000', 5), 'فهد الدوسري', '+966500000005', true, CITY.riyadh, { at: '2026-12-01T09:00:00.000Z', reason: 'احتيال في أكثر من محادثة', by: ADMIN, reportId: uid('c1000000', 2030) });
  const noura = user(uid('e1000000', 6), 'نورة العتيبي', '+966500000006', false, CITY.riyadh);
  const majed = user(uid('e1000000', 7), 'ماجد الحربي', '+966500000007', false, CITY.hail);
  const mansour = user(uid('e1000000', 8), 'منصور الدوسري', '+966500000008', false, CITY.buraydah);
  const khaled = user(uid('e1000000', 9), 'خالد المطيري', '+966500000009', false, CITY.ahsa, { at: '2026-12-10T08:00:00.000Z', reason: 'نشر طلبات مكررة ومضللة', by: ADMIN, reportId: null });
  const turki = user(uid('e1000000', 10), 'تركي العنزي', '+966500000010', false, CITY.buraydah);
  const saad = user(uid('e1000000', 11), 'سعد الغامدي', '+966500000011', false, CITY.kharj);
  const wadi = user(uid('e1000000', 12), 'مؤسسة وادي الخير للأعلاف', '+966500000012', false, CITY.kharj);
  const wahah = user(LISTING_REMOVED.seller.id, LISTING_REMOVED.seller.name, LISTING_REMOVED.seller.phone!, true, CITY.kharj);
  const person = ({ id, name }: Person): Person => ({ id, name });
  const owner = (u: User) => ({ ...person(u), feedBanned: false });
  const seller = (u: User) => ({ ...person(u), city: u.city, sellerSince: '2026-06-01T09:00:00.000Z', feedBanned: false, phone: u.phone });

  const at = FEED_TYPE.createdAt;
  const types = SEEDED_TYPES.map(([code, ar, en], i) => ({ id: i ? uid('a7000000', i + 1) : LISTING_ROW.type.id, code, name: { ar, en }, sortOrder: i + 1, isHidden: false, createdAt: at, updatedAt: at }));
  types.push({ id: uid('a7000000', 6), code: 'mixed', name: { ar: 'خلطة أعلاف', en: 'Mixed feed' }, sortOrder: 6, isHidden: true, createdAt: at, updatedAt: at });
  const T = Object.fromEntries(types.map((t) => [t.code, { id: t.id, code: t.code, name: t.name }]));

  const removed = (removedAt: string, removedReasonCode: RemoveBody['reasonCode'], removedNote: string | null) => ({ status: 'removed' as const, removedAt, removedReasonCode, removedNote, removedBy: ADMIN });
  const listing = (n: number, title: string, by: User, type: string, price: number, unit: Unit, city: string, createdAt: string, extra: Partial<Listing> = {}): Listing => {
    const weight = unit === 'bag' ? 40 : unit === 'bale' ? 20 : null;
    return {
      id: uid('a1000000', n), type: T[type]!, title, description: `${title}، نظيف وجاهز للتسليم`, quantity: 80, minOrderQuantity: null, unit, unitWeightKg: weight,
      priceHalalasPerUnit: price, pricePerKgHalalas: weight && Math.round(price / weight), city,
      images: [1, 2].map((k) => ({ mediaId: uid('9b000000', n * 10 + k), url: `${PHOTO[k - 1]}?listing=${n}` })),
      deliveryAvailable: false, deliveryNotes: null, status: 'active', expiresAt: plus(createdAt, 30 * D), seller: seller(by),
      openReports: 0, removedAt: null, removedReasonCode: null, removedNote: null, removedBy: null, reports: [], allowedActions: [], createdAt, updatedAt: createdAt, ...extra,
    };
  };
  const l1: Listing = { ...structuredClone(LISTING_REMOVED), ...structuredClone(LISTING_ROW), seller: structuredClone(LISTING_REMOVED.seller), images: [{ ...LISTING_ROW.images[0]!, url: PHOTO[0] }], removedBy: null, reports: [], allowedActions: [] };
  const l2 = listing(2, 'شعير مطحون للإبل', palms, 'barley', 9200, 'bag', CITY.riyadh, ago(3 * D), { deliveryAvailable: true, deliveryNotes: 'داخل الرياض فقط' });
  const l3 = listing(3, 'علف أغنام مركّز', sultan, 'concentrate', 13500, 'bag', CITY.buraydah, ago(2 * D));
  const l4 = listing(4, 'علف ماشية حلّاب', sahl, 'concentrate', 14800, 'bag', CITY.ahsa, ago(4 * D));
  const l5 = listing(5, 'تبن قمح مكبوس', shammari, 'straw', 2100, 'bale', CITY.hail, ago(6 * D), removed(ago(D - H), 'offensive_content', 'صور وعبارات مخالفة في الإعلان'));
  const l6 = listing(6, 'برسيم رودس أخضر', fahad, 'alfalfa', 3000, 'bale', CITY.riyadh, ago(20 * D));
  const l7 = listing(7, 'شعير بلدي نظيف', palms, 'barley', 8500, 'bag', CITY.riyadh, ago(8 * D), { status: 'paused' });
  const l8 = listing(8, 'ذرة صفراء مجروشة', shammari, 'corn', 6000, 'ton', CITY.hail, ago(40 * D), { status: 'expired', unitWeightKg: null, pricePerKgHalalas: 6 });
  // The post the contract's #2041 is about (its context id); the report's title is the snapshot from before an edit.
  const l9 = listing(9, 'علف ماشية حلّاب بالجملة', sahl, 'concentrate', 14500, 'bag', CITY.ahsa, ago(5 * D), { id: REPORT.context.id });

  const request = (n: number, by: User, type: string, quantity: number, unit: Unit, city: string, createdAt: string, extra: Partial<BuyRequest> = {}): BuyRequest => ({
    id: uid('b1000000', n), type: T[type]!, quantity, unit, unitWeightKg: null, budgetHalalasPerUnit: null, city, neededBy: null, notes: `التوصيل إلى ${city}`,
    status: 'open', expiresAt: plus(createdAt, 14 * D), responsesCount: 0, owner: { ...person(by), phone: by.phone, feedBanned: false },
    openReports: 0, removedAt: null, removedReasonCode: null, removedNote: null, removedBy: null, reports: [], allowedActions: [], createdAt, ...extra,
  });
  const b1: BuyRequest = structuredClone(REQUEST);
  const b2 = request(2, noura, 'barley', 20, 'bag', CITY.riyadh, ago(D), { notes: 'شعير للإبل، التوصيل للمزرعة', budgetHalalasPerUnit: 9000, neededBy: riyadhDay(ago(-7 * D)), responsesCount: 1 });
  const b3 = request(3, majed, 'straw', 30, 'bale', CITY.hail, ago(5 * D), { status: 'closed', responsesCount: 2 });
  const b4 = request(4, mansour, 'concentrate', 100, 'bag', CITY.buraydah, ago(20 * D), { status: 'expired', responsesCount: 11 });
  const b5 = request(5, khaled, 'alfalfa', 200, 'bale', CITY.ahsa, ago(16 * D), { notes: 'أعلاف بالجملة بأسعار منافسة', ...removed(ago(15 * D), 'duplicate', null) });

  const ctx = (p: Listing | BuyRequest): ReportContext =>
    'seller' in p ? { type: 'feed_listing', id: p.id, title: p.title } : { type: 'feed_buy_request', id: p.id, title: requestTitle(titleAr, p, 'ar') };
  type Act = Report['actions'][number];
  const act = (action: Act['action'], at: string, note: string | null = null): Act => ({ action, note, at, by: ADMIN });
  const report = (
    number: number, status: Report['status'], targetType: Report['targetType'], reason: Report['reason'], reporter: User, reported: User, post: Listing | BuyRequest,
    createdAt: string, actions: Act[] = [], note: string | null = null,
  ): Report => ({
    id: uid('c1000000', number), number, status, targetType, targetId: targetType === 'conversation' ? uid('f1000000', number) : post.id, reason, note,
    reporter: person(reporter), reportedUser: owner(reported), context: { ...ctx(post), status: post.status }, previousReports: 0, actions, allowedActions: [],
    createdAt, closedAt: isLive(status) ? null : (actions.at(-1)?.at ?? createdAt),
  });
  const rr3At = ago(D + 2 * H);
  const reports = [
    report(2008, 'dismissed', 'conversation', 'harassment', mansour, sahl, l4, '2026-10-05T08:00:00.000Z', [act('dismiss', '2026-10-05T12:00:00.000Z')]),
    // A second earlier report on «مؤسسة السهل», so #2041's previousReports is the contract's 2.
    report(2015, 'dismissed', 'conversation', 'other', noura, sahl, l4, '2026-10-20T08:00:00.000Z', [act('dismiss', '2026-10-20T11:00:00.000Z')]),
    report(2019, 'actioned', 'listing', 'fraud', noura, wahah, l1, '2026-10-28T09:00:00.000Z', [act('warn', '2026-10-28T10:00:00.000Z'), act('close', '2026-10-28T10:30:00.000Z')]),
    report(2030, 'actioned', 'conversation', 'fraud', majed, fahad, l6, '2026-12-01T07:30:00.000Z', [act('ban', fahad.ban!.at, fahad.ban!.reason)]),
    structuredClone(REPORT),
    report(2043, 'dismissed', 'conversation', 'other', mansour, palms, l2, lastSunday(), [act('dismiss', plus(lastSunday(), 2 * H))], 'البائع لا يرد على الرسائل'),
    // In review because this report removed its post (§3.2): warn, ban and close stay.
    report(2044, 'in_review', 'conversation', 'offensive_content', majed, shammari, l5, rr3At, [act('remove_content', l5.removedAt!, 'صور وعبارات مخالفة في الإعلان')]),
    report(2045, 'open', 'conversation', 'harassment', noura, fahad, l6, ago(2 * H)),
    report(2046, 'open', 'conversation', 'fraud', sultan, sahl, l4, ago(12 * MIN)),
    report(2047, 'open', 'listing', 'offensive_content', noura, sultan, l3, ago(30 * MIN), [], 'الصور لا تخص المنتج'),
    report(2048, 'open', 'buy_request', 'fraud', sultan, noura, b2, ago(3 * H)),
  ];

  const document = (n: number) => ({ ...APPLICATION.document!, url: `${PHOTO[1]}?document=d${n}&X-Amz-Expires=300&X-Amz-Signature=mock`, expiresAt: plus(nowIso(), 5 * MIN) });
  const application = (n: number, u: User, businessName: string, crNumber: string | null, types: string[], createdAt: string, extra: Partial<SellerApplication> = {}): SellerApplication => ({
    ...structuredClone(APPLICATION), id: uid('d1000000', n), applicant: { ...person(u), phone: u.phone, isFeedSeller: false, feedBanned: false },
    businessName, crNumber, city: u.city, types: types.map((c) => T[c]!), document: document(n), createdAt, ...extra,
  });
  const decided = (decidedAt: string) => ({ decidedAt, decidedBy: ADMIN });
  const applications = [
    { ...structuredClone(APPLICATION), document: document(1) },
    // The v1 contract's example, kept for its id: no CR number and no document.
    { ...application(1, wadi, 'مؤسسة وادي الخير للأعلاف', null, ['alfalfa'], '2026-12-26T09:00:00.000Z'), id: '1b2c3d4e-5f60-4718-8293-a4b5c6d7e8f9', document: null },
    application(2, turki, 'مزارع الريف للأعلاف', '1131234567', ['straw', 'barley'], ago(D), { notes: 'نورّد التبن والشعير من مزارعنا في القصيم' }),
    application(3, palms, 'مزارع النخيل للأعلاف', '1010456789', ['barley'], '2026-11-01T08:00:00.000Z', { status: 'approved', ...decided('2026-11-02T09:00:00.000Z') }),
    application(4, saad, 'محل البركة للأعلاف', '4030111222', ['concentrate'], '2026-11-20T08:00:00.000Z', {
      status: 'rejected', ...decided('2026-11-21T10:00:00.000Z'), rejectionReasonCode: 'invalid_registration', rejectionNote: 'رقم السجل لا يطابق اسم المنشأة',
    }),
  ];

  return {
    users: [sahl, sultan, palms, shammari, fahad, noura, majed, mansour, khaled, turki, saad, wadi, wahah], types, applications,
    listings: [l1, l2, l3, l4, l5, l6, l7, l8, l9], requests: [b1, b2, b3, b4, b5], reports, settings: { ...FEED_SETTINGS },
  };
}
const state = (): State => (g.__feed ??= seed());

// ——— The guards and the views (derived on every read, so a list never drifts from its detail) ———

const PAGE = 10;
/** The API's `message` per code in the caller's language (moderation.md §6, the existing codes' error-messages.constants.ts). */
const MESSAGES: Record<string, [ar: string, en: string]> = {
  NOT_FOUND: ['ما لقينا اللي تدوّر عليه', 'The requested resource was not found.'],
  PERMISSION_DENIED: ['ما عندك صلاحية لهالإجراء، كلّم مدير الحساب', 'Your account does not have the permission for this action.'],
  // eslint-disable-next-line no-restricted-syntax -- the API's English message («right now»), not a class name
  FEATURE_DISABLED: ['هالخدمة غير متاحة حاليًا', 'This feature is not available right now.'],
  REPORT_ACTION_NOT_ALLOWED: ['هذا الإجراء غير متاح لهذا البلاغ', "This action isn't available for this report"],
  SELLER_APPLICATION_NOT_PENDING: ['تمت مراجعة الطلب مسبقًا', 'This application was already decided'],
  LISTING_ACTION_NOT_ALLOWED: ['هذا الإجراء غير متاح لهذا الإعلان', "This action isn't available for this post"],
  FEED_BAN_UNCHANGED: ['حالة الإيقاف لم تتغير', 'The suspension is already in that state'],
};
// FEED_TYPE_CODE_TAKEN has no message in feed.md §8 yet: the page shows its own text.
const fail = (lang: string, code: string, status: number, details?: unknown) =>
  ({ ok: false as const, code, status, details, message: MESSAGES[code]?.[lang === 'en' ? 1 : 0] });
const notFound = (lang: string) => fail(lang, 'NOT_FOUND', 404);
/** A cursor the mock never wrote, refused as the API's IsPageCursor does (P4U2-4). */
const badCursor = (lang: string, cursor: string | undefined) =>
  cursor !== undefined && !/^\d+$/.test(cursor) ? fail(lang, 'VALIDATION_FAILED', 400, [{ field: 'cursor', constraints: ['isPageCursor'] }]) : null;
const denied = (lang: string, permission: 'feed' | 'settings') => fail(lang, 'PERMISSION_DENIED', 403, { permission });
const disabled = (lang: string, feature: 'feed' | 'chat') => fail(lang, 'FEATURE_DISABLED', 404, { feature });
const conflict = (lang: string, code: string, details: unknown) => fail(lang, code, 409, details);
const limited = (token: string) => token.endsWith('-limited');
/** Flag first (404 FEATURE_DISABLED), then the area (403): null when the call may go on. */
async function guard(token: string, lang: string, chat = false) {
  const f = await mockFlags.flags('ar');
  if (!f.ok || !f.data.feed) return disabled(lang, 'feed');
  if (chat && !f.data.chat) return disabled(lang, 'chat');
  return limited(token) ? denied(lang, 'feed') : null;
}
const page = <T>(rows: T[], cursor: string | undefined) => {
  const start = cursor ? Number(cursor) || 0 : 0;
  return { items: rows.slice(start, start + PAGE), nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null };
};
const ok = <T>(data: T): ApiResult<T> => ({ ok: true, data: structuredClone(data) });
const has = (vs: (string | null | undefined)[], q: string | undefined) => !q || vs.some((v) => v?.toLowerCase().includes(q.toLowerCase()));
const inDays = (iso: string, from?: string, to?: string) => (!from || riyadhDay(iso) >= from) && (!to || riyadhDay(iso) <= to);
/** §5.3: an exact free-text city. */
const isCity = (c: string | undefined, city?: string) => !city || c === city.trim();
const byNewest = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt);
const nowIso = () => new Date().toISOString();

const userOf = (id: string) => state().users.find((u) => u.id === id);
const banned = (id: string) => !!userOf(id)?.ban;
const typeOf = (id: string) => {
  const t = state().types.find((x) => x.id === id);
  return t ? { id, code: t.code, name: t.name } : undefined;
};
const postOf = (c: ReportContext) => (c.type === 'feed_listing' ? state().listings : state().requests).find((p) => p.id === c.id);
/** A post's reports (§5.3): its own and the conversation reports about it share its `context`. */
const reportsOn = (type: ReportContext['type'], id: string) => state().reports.filter((r) => r.context.type === type && r.context.id === id).sort(byNewest);
const postView = <P extends Listing | BuyRequest>(p: P, type: ReportContext['type']): P => {
  const on = reportsOn(type, p.id);
  return {
    ...p,
    type: typeOf(p.type.id) ?? p.type,
    openReports: on.filter((r) => isLive(r.status)).length,
    reports: on.slice(0, 20).map(({ id, number, targetType, reason, status, createdAt }) => ({ id, number, targetType, reason, status, createdAt })),
    allowedActions: postAllowedActions(p.status),
  };
};
const listingView = (l: Listing): Listing => ({ ...postView(l, 'feed_listing'), seller: { ...l.seller, feedBanned: banned(l.seller.id) } });
const requestView = (b: BuyRequest): BuyRequest => ({ ...postView(b, 'feed_buy_request'), owner: { ...b.owner, feedBanned: banned(b.owner.id) } });
const listingRow = ({ seller: { phone: _p, ...seller }, removedBy: _b, reports: _r, allowedActions: _a, ...row }: Listing): ListingRow => ({ ...row, seller });
const requestRow = ({ removedBy: _b, reports: _r, allowedActions: _a, ...row }: BuyRequest): RequestRow => row;

const reportView = (r: Report): Report => {
  const postStatus = postOf(r.context)?.status ?? null;
  const userBanned = banned(r.reportedUser.id);
  return {
    ...r,
    reportedUser: { ...r.reportedUser, feedBanned: userBanned },
    context: { ...r.context, status: postStatus },
    previousReports: state().reports.filter((x) => x.reportedUser.id === r.reportedUser.id && x.createdAt < r.createdAt).length,
    allowedActions: reportAllowedActions(r, { postStatus, userBanned }),
  };
};
const reportRow = ({ id, number, status, targetType, reason, reporter, reportedUser, context: { type, id: cid, title }, createdAt }: Report): ReportRow => ({
  id, number, status, targetType, reason, reporter, reportedUser, context: { type, id: cid, title }, createdAt,
});
const applicationView = (a: SellerApplication): SellerApplication => ({
  ...a,
  applicant: { ...a.applicant, isFeedSeller: !!userOf(a.applicant.id)?.isFeedSeller, feedBanned: banned(a.applicant.id) },
  allowedActions: a.status === 'pending' ? ['approve', 'reject'] : [],
});
const banState = ({ id, name, phone, isFeedSeller, ban }: User): BanState => ({
  id, name, phone, isFeedSeller, feedBanned: !!ban, feedBannedAt: ban?.at ?? null, feedBanReason: ban?.reason ?? null, bannedBy: ban?.by ?? null, reportId: ban?.reportId ?? null,
});

// ——— The writes (§3.2 cascades) ———

/** Closes every other live report that `match`es with a `closed_by_cascade` row naming the cause. */
function cascade(match: (r: Report) => boolean, note: string, source: Report | null) {
  const at = nowIso();
  for (const r of state().reports) {
    if (r === source || !isLive(r.status) || !match(r)) continue;
    Object.assign(r, { status: 'actioned', closedAt: at, actions: [...r.actions, { action: 'closed_by_cascade', note, at, by: null }] } satisfies Partial<Report>);
  }
}
function remove(p: Listing | BuyRequest, type: ReportContext['type'], { reasonCode, note }: RemoveBody, source: Report | null) {
  Object.assign(p, { status: 'removed', removedAt: nowIso(), removedReasonCode: reasonCode, removedNote: note, removedBy: ADMIN });
  cascade((r) => r.context.type === type && r.context.id === p.id, source ? `remove #${source.number}` : 'remove', source);
}
function restore(p: Listing | BuyRequest, live: 'active' | 'open') {
  Object.assign(p, { status: restoredStatus(live, p.expiresAt, new Date()), removedAt: null, removedReasonCode: null, removedNote: null, removedBy: null });
}
function ban(u: User, reason: string, source: Report | null) {
  u.ban = { at: nowIso(), reason, by: ADMIN, reportId: source?.id ?? null };
  cascade((r) => r.reportedUser.id === u.id, source ? `ban #${source.number}` : 'ban', source);
}

const listingFind = (id: string) => state().listings.find((l) => l.id === id);
const requestFind = (id: string) => state().requests.find((b) => b.id === id);
const reportFind = (id: string) => state().reports.find((r) => r.id === id);
const applicationFind = (id: string) => state().applications.find((a) => a.id === id);

/** The messages of a reported conversation up to the report (§5.4): the contract's for #2041, Figma's chat for the rest. */
function messagesOf(r: Report): TranscriptMessage[] {
  if (r.id === REPORT.id) return TRANSCRIPT.items.map((m) => (m.image ? { ...m, image: { ...m.image, url: `${PHOTO[0]}?chat=c1&X-Amz-Expires=300` } } : m));
  const at = (m: number) => plus(r.createdAt, -m * MIN);
  const [buyer, seller] = [r.reporter.id, r.reportedUser.id];
  const msg = (k: number, senderId: string, body: string, m: number, image: TranscriptMessage['image'] = null): TranscriptMessage => ({
    id: uid('9a000000', r.number * 10 + k), senderId, type: image ? 'image' : 'text', body, image, readAt: k < 4 ? at(m - 1) : null, createdAt: at(m),
  });
  return [
    msg(1, seller, 'السعر 148.00 ر.س للكيس، حوّل عربونًا 500.00 ر.س على الحساب قبل الشحن.', 16),
    msg(2, buyer, 'هل يمكن المعاينة أولًا في المزرعة؟', 13),
    msg(3, seller, 'لا، التحويل أولًا ثم نرسل الصورة.', 12, { url: `${PHOTO[0]}?chat=${r.targetId}&X-Amz-Expires=300`, expiresAt: plus(nowIso(), 5 * MIN), contentType: 'image/jpeg' }),
    msg(4, buyer, 'سأبلّغ عن الإعلان.', 8),
  ];
}

const tabOf = (s: Report['status']) => (s === 'actioned' || s === 'dismissed' ? 'closed' : s);

export const mockFeed: FeedBackend = {
  // ——— Seller applications (§5.2) ———
  async applications(token, lang, { status, q, cursor }) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const bad = badCursor(lang, cursor);
    if (bad) return bad;
    const rows = state().applications
      .map(applicationView)
      .filter((a) => (!status || a.status === status) && has([a.applicant.name, a.applicant.phone, a.businessName], q))
      // Pending first, oldest first; then the rest newest first.
      .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || (a.status === 'pending' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)));
    return ok(page(rows, cursor));
  },
  async applicationCounts(token, lang) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const c: SellerApplicationCounts = { pending: 0, approved: 0, rejected: 0 };
    for (const a of state().applications) c[a.status] += 1;
    return ok(c);
  },
  async application(token, lang, id) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const a = applicationFind(id);
    return a ? ok(applicationView(a)) : notFound(lang);
  },
  async approve(token, lang, id) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const a = applicationFind(id);
    if (!a) return notFound(lang);
    if (a.status !== 'pending') return conflict(lang, 'SELLER_APPLICATION_NOT_PENDING', { status: a.status });
    Object.assign(a, { status: 'approved', decidedAt: nowIso(), decidedBy: ADMIN });
    userOf(a.applicant.id)!.isFeedSeller = true;
    return ok(applicationView(a));
  },
  async reject(token, lang, id, { reasonCode, note }) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const a = applicationFind(id);
    if (!a) return notFound(lang);
    if (a.status !== 'pending') return conflict(lang, 'SELLER_APPLICATION_NOT_PENDING', { status: a.status });
    Object.assign(a, { status: 'rejected', decidedAt: nowIso(), decidedBy: ADMIN, rejectionReasonCode: reasonCode, rejectionNote: note });
    return ok(applicationView(a));
  },

  // ——— Listings (§5.3) ———
  async listings(token, lang, { status, group, typeId, city, q, from, to, reported, sellerBanned, cursor }) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const bad = badCursor(lang, cursor);
    if (bad) return bad;
    const statuses = status?.split(',');
    const rows = state().listings
      .map(listingView)
      .filter((l) =>
        (!statuses || statuses.includes(l.status)) && (group !== 'removed_or_banned' || l.status === 'removed' || l.seller.feedBanned) && (!typeId || l.type.id === typeId) &&
        isCity(l.city, city) && has([l.title, l.seller.name], q) && inDays(l.createdAt, from, to) &&
        (reported === undefined || l.openReports > 0 === reported) && (sellerBanned === undefined || l.seller.feedBanned === sellerBanned))
      .sort(byNewest)
      .map(listingRow);
    return ok(page(rows, cursor));
  },
  async listingCounts(token, lang) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const c: ListingCounts = { reported: 0, published: 0, removedOrBanned: 0, active: 0, paused: 0, expired: 0, removed: 0 };
    for (const l of state().listings.map(listingView)) {
      c[l.status] += 1;
      if (l.openReports > 0) c.reported += 1;
      if (l.status !== 'removed') c.published += 1;
      if (l.status === 'removed' || l.seller.feedBanned) c.removedOrBanned += 1;
    }
    return ok(c);
  },
  async listing(token, lang, id) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const l = listingFind(id);
    return l ? ok(listingView(l)) : notFound(lang);
  },
  async removeListing(token, lang, id, body) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const l = listingFind(id);
    if (!l) return notFound(lang);
    if (l.status === 'removed') return conflict(lang, 'LISTING_ACTION_NOT_ALLOWED', { status: l.status, action: 'remove' });
    remove(l, 'feed_listing', body, null);
    return ok(listingView(l));
  },
  async restoreListing(token, lang, id) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const l = listingFind(id);
    if (!l) return notFound(lang);
    if (l.status !== 'removed') return conflict(lang, 'LISTING_ACTION_NOT_ALLOWED', { status: l.status, action: 'restore' });
    restore(l, 'active');
    return ok(listingView(l));
  },

  // ——— Buy requests (§5.3) ———
  async requests(token, lang, { status, typeId, city, q, from, to, reported, ownerBanned, cursor }) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const bad = badCursor(lang, cursor);
    if (bad) return bad;
    const statuses = status?.split(',');
    const rows = state().requests
      .map(requestView)
      .filter((b) =>
        (!statuses || statuses.includes(b.status)) && (!typeId || b.type.id === typeId) && isCity(b.city, city) && has([b.notes, b.owner.name], q) &&
        inDays(b.createdAt, from, to) && (reported === undefined || b.openReports > 0 === reported) && (ownerBanned === undefined || b.owner.feedBanned === ownerBanned))
      .sort(byNewest)
      .map(requestRow);
    return ok(page(rows, cursor));
  },
  async requestCounts(token, lang) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const c: RequestCounts = { reported: 0, open: 0, closed: 0, expired: 0, removed: 0 };
    for (const b of state().requests.map(requestView)) {
      c[b.status] += 1;
      if (b.openReports > 0) c.reported += 1;
    }
    return ok(c);
  },
  async request(token, lang, id) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const b = requestFind(id);
    return b ? ok(requestView(b)) : notFound(lang);
  },
  async removeRequest(token, lang, id, body) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const b = requestFind(id);
    if (!b) return notFound(lang);
    if (b.status === 'removed') return conflict(lang, 'LISTING_ACTION_NOT_ALLOWED', { status: b.status, action: 'remove' });
    remove(b, 'feed_buy_request', body, null);
    return ok(requestView(b));
  },
  async restoreRequest(token, lang, id) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const b = requestFind(id);
    if (!b) return notFound(lang);
    if (b.status !== 'removed') return conflict(lang, 'LISTING_ACTION_NOT_ALLOWED', { status: b.status, action: 'restore' });
    restore(b, 'open');
    return ok(requestView(b));
  },

  // ——— Reports (§5.4) ———
  async reports(token, lang, { status, targetType, reason, city, q, from, to, cursor }) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const bad = badCursor(lang, cursor);
    if (bad) return bad;
    const rows = state().reports
      .filter((r) =>
        (!status || tabOf(r.status) === status) && (!targetType || r.targetType === targetType) && (!reason || r.reason === reason) &&
        isCity(postOf(r.context)?.city, city) && (!q || reportMatches(r, q)) && inDays(r.createdAt, from, to))
      .sort(byNewest)
      .map((r) => reportRow(reportView(r)));
    return ok(page(rows, cursor));
  },
  async reportCounts(token, lang) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const zero = () => ({ open: 0, in_review: 0, closed: 0 });
    const c: ReportCounts = { conversation: zero(), listing: zero(), buy_request: zero() };
    for (const r of state().reports) c[r.targetType][tabOf(r.status)] += 1;
    return ok(c);
  },
  async report(token, lang, id) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const r = reportFind(id);
    return r ? ok(reportView(r)) : notFound(lang);
  },
  async act(token, lang, id, { action, reasonCode, note }) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const r = reportFind(id);
    if (!r) return notFound(lang);
    // §5.4: a live report's remove_content on a post removed (or deleted) since the GET is the post's 409, not the report's.
    const postStatus = postOf(r.context)?.status ?? null;
    if (action === 'remove_content' && isLive(r.status) && (postStatus === 'removed' || postStatus === null)) {
      return conflict(lang, 'LISTING_ACTION_NOT_ALLOWED', { status: postStatus, action: 'remove' });
    }
    if (!reportView(r).allowedActions.includes(action)) return conflict(lang, 'REPORT_ACTION_NOT_ALLOWED', { status: r.status, action });
    const n = note ?? null;
    if (action === 'remove_content') remove(postOf(r.context)!, r.context.type, { reasonCode: reasonCode!, note: n }, r);
    if (action === 'ban') ban(userOf(r.reportedUser.id)!, n!, r);
    const status = reportStatusAfter(action);
    const at = nowIso();
    Object.assign(r, { status, closedAt: isLive(status) ? null : at, actions: [...r.actions, { action, note: n, at, by: ADMIN }] } satisfies Partial<Report>);
    return ok(reportView(r));
  },
  async transcript(token, lang, id, cursor) {
    const refused = await guard(token, lang, true);
    if (refused) return refused;
    const r = reportFind(id);
    if (!r || r.targetType !== 'conversation') return notFound(lang);
    const participants = r.id === REPORT.id ? TRANSCRIPT.participants : [r.reporter, { id: r.reportedUser.id, name: r.reportedUser.name }];
    return ok({ conversationId: r.targetId, participants, ...page(messagesOf(r), cursor) });
  },

  // ——— Bans (§5.5) ———
  async banned(token, lang, { q, cursor }) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const bad = badCursor(lang, cursor);
    if (bad) return bad;
    const rows = state().users.filter((u) => u.ban && has([u.name, u.phone], q)).sort((a, b) => b.ban!.at.localeCompare(a.ban!.at)).map(banState);
    return ok(page(rows, cursor));
  },
  async banState(token, lang, userId) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const u = userOf(userId);
    return u ? ok(banState(u)) : notFound(lang);
  },
  async ban(token, lang, userId, { reason }) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const u = userOf(userId);
    if (!u) return notFound(lang);
    if (u.ban) return conflict(lang, 'FEED_BAN_UNCHANGED', { feedBanned: true });
    ban(u, reason, null);
    return ok(banState(u));
  },
  async unban(token, lang, userId) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const u = userOf(userId);
    if (!u) return notFound(lang);
    if (!u.ban) return conflict(lang, 'FEED_BAN_UNCHANGED', { feedBanned: false });
    u.ban = null;
    return ok(banState(u));
  },

  // ——— Types and settings (feed.md §4.7): open whatever the flag ———
  async types(token, lang) {
    if (limited(token)) return denied(lang, 'feed');
    const items = [...state().types]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt))
      .map((t) => ({ ...t, activeListingsCount: state().listings.filter((l) => l.type.id === t.id && l.status === 'active').length }));
    return ok({ items });
  },
  async createType(token, lang, { code, name, sortOrder }) {
    if (limited(token)) return denied(lang, 'feed');
    if (state().types.some((t) => t.code === code)) return conflict(lang, 'FEED_TYPE_CODE_TAKEN', { code });
    const at = nowIso();
    const t = { id: crypto.randomUUID(), code, name, sortOrder, isHidden: false, createdAt: at, updatedAt: at };
    state().types.push(t);
    return { ok: true, data: { ...structuredClone(t), activeListingsCount: 0 }, status: 201 };
  },
  async updateType(token, lang, id, patch) {
    if (limited(token)) return denied(lang, 'feed');
    const t = state().types.find((x) => x.id === id);
    if (!t) return notFound(lang);
    Object.assign(t, Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)), { updatedAt: nowIso() });
    return ok({ ...t, activeListingsCount: state().listings.filter((l) => l.type.id === t.id && l.status === 'active').length });
  },
  async settings(token, lang) {
    return limited(token) ? denied(lang, 'settings') : ok(state().settings);
  },
  async updateSettings(token, lang, body) {
    if (limited(token)) return denied(lang, 'settings');
    return ok((state().settings = { ...body }));
  },
};
