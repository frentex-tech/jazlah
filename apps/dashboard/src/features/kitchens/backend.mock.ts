// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Seeded as the
// «المطابخ» frame (131:77292): four kitchens (one full today, one paused) with their users, and six dishes (one inactive).
// The `kitchens` flag off answers FEATURE_DISABLED (404); an admin access token ending in «-limited» PERMISSION_DENIED.
import { mockCoverage } from '@/features/coverage/backend.mock';
import { MOCK_PLATFORM } from '@/features/admin-vendors/backend.mock';
import { mockFlags } from '@/features/flags/backend.mock';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { KitchensBackend } from './backend';
import type { Product, ProductContent } from '@/features/catalog/types';
import type { Schemas } from '@/api/client';
import { maskPhone, SAUDI, type Dish, type DishBody, type Kitchen, type KitchenPatch, type KitchenUser, type ProductCooking } from './schema';

const PAGE = 20;
type Bilingual = Schemas['LocalizedTextResponseDto'];
type StoredKitchen = Omit<Kitchen, 'zones' | 'dishes' | 'supervisor' | 'usersCount' | 'isFullToday'> & { zoneIds: string[]; dishIds: string[] };
type StoredUser = KitchenUser & { e164: string; kitchenId: string };
type State = { kitchens: StoredKitchen[]; dishes: Omit<Dish, 'kitchensCount'>[]; users: StoredUser[]; zones: Map<string, Bilingual>; cookOptions?: Map<string, { dishId: string; extraPriceHalalas: number }[]> };
const g = globalThis as { __kitchens?: State };

const NORTH_RIYADH = '6f1c2a3e-1d2b-4c5d-8e9f-0a1b2c3d4e5f'; // the coverage mock's zone
const uuid = (kind: string, n: number) => `${kind}000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function seed(): State {
  const at = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  const dishes = (
    [['مندي لحم', 'Lamb mandi', 4, 9000], ['مظبي لحم', 'Lamb madhbi', 4, 9500], ['كبسة لحم', 'Lamb kabsa', 5, 8500], ['حنيذ', 'Haneeth', 6, 12_000], ['مفطح', 'Whole lamb mufatah', 15, 45_000], ['مرقوق', 'Marqooq', 4, 6000]] as const
  ).map(([ar, en, servesPeople, costHalalas], i) => ({ id: uuid('d1', i + 1), name: { ar, en }, servesPeople, costHalalas, isActive: i < 5, createdAt: at(30 - i) }));
  const all = dishes.slice(0, 5).map((d) => d.id);
  const kitchens: StoredKitchen[] = (
    [
      ['مطبخ جزلة المركزي', 'Jazlah Central Kitchen', 'الرياض', 'طريق الملك فهد، حي العليا', 24.7136, 46.6753, 120, 84, 'active', [NORTH_RIYADH], all],
      ['مطبخ الخرج', 'Al Kharj Kitchen', 'الخرج', 'طريق الملك عبدالعزيز، حي الخالدية', 24.1556, 47.3346, 60, 22, 'active', [], all.slice(0, 3)],
      ['مطبخ شمال الرياض', 'North Riyadh Kitchen', 'الرياض', 'طريق أبي بكر الصديق، حي النرجس', 24.8402, 46.6620, 80, 80, 'active', [NORTH_RIYADH], all.slice(0, 4)],
      ['مطبخ الدرعية', 'Diriyah Kitchen', 'الدرعية', 'طريق الملك خالد، حي البجيري', 24.7340, 46.5750, 40, 0, 'paused', [], all.slice(0, 2)],
    ] as const
  ).map(([ar, en, city, address, lat, lng, dailyCapacity, todayLoad, status, zoneIds, dishIds], i) => ({
    id: uuid('a1', i + 1), name: { ar, en }, city, address, location: { lat, lng }, phone: `+96655100000${i}`, zoneIds: [...zoneIds], dishIds: [...dishIds],
    dailyCapacity, todayLoad, status, createdAt: at(20 - i), updatedAt: at(5),
  }));
  const users: StoredUser[] = (
    [[0, 'سلطان الدوسري', '+966551234567', true, 1], [0, 'مها العنزي', '+966552345678', true, null], [1, 'عبدالله المطيري', '+966553456789', true, 2], [2, 'ياسر القحطاني', '+966554567890', true, 0], [3, 'فيصل الزهراني', '+966555678901', true, 9], [3, 'خالد الشمري', '+966556789012', false, 30]] as const
  ).map(([k, name, e164, isActive, seen], i) => ({
    id: uuid('b1', i + 1), kitchenId: kitchens[k]!.id, name, e164, phone: maskPhone(e164), isActive, lastSignInAt: seen === null ? null : at(seen + 0.1), invitedAt: at(19 - i),
  }));
  return { kitchens, dishes, users, zones: new Map([[NORTH_RIYADH, { ar: 'شمال الرياض', en: 'North Riyadh' }]]) };
}
const state = (): State => (g.__kitchens ??= seed());
// §5.4: JAZLA's «ضلوع غنم للمشاوي» (the catalog mock's b1…05) can be cooked as mandi or kabsa.
const cookOptions = () => (state().cookOptions ??= new Map([['b1000000-0000-4000-8000-000000000005', [{ dishId: uuid('d1', 1), extraPriceHalalas: 9000 }, { dishId: uuid('d1', 3), extraPriceHalalas: 8500 }]]]));

const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const disabled = { ok: false, code: 'FEATURE_DISABLED', status: 404, details: { feature: 'kitchens' } } as const;
const notFound = (field?: string) => ({ ok: false, code: 'NOT_FOUND', status: 404, ...(field && { details: { field } }) }) as const;
/** The flag first (404 for everyone), then the permission, as the API's guards. */
async function refused(token: string) {
  const flags = await mockFlags.flags('');
  if (!flags.ok || !flags.data.kitchens) return disabled;
  return token.endsWith('-limited') ? denied : null;
}
const page = <T,>(rows: T[], cursor?: string, limit = PAGE) => {
  const start = cursor ? Number(cursor) || 0 : 0;
  return { items: rows.slice(start, start + limit), nextCursor: start + limit < rows.length ? String(start + limit) : null };
};
const byName = <T extends { name: Bilingual }>(a: T, b: T) => a.name.ar.localeCompare(b.name.ar, 'ar');
const lower = (s: string) => s.trim().toLowerCase();
/** The other row with the same name, in either language: `ar` or `en`. */
const takenField = (rows: { id: string; name: Bilingual }[], name: Bilingual | undefined, id?: string) =>
  name && (['ar', 'en'] as const).find((f) => rows.some((r) => r.id !== id && lower(r.name[f]) === lower(name[f])));
// Saudi Arabia's bounding box, as the API checks a kitchen's pickup point.
const inSaudi = ({ lat, lng }: { lat: number; lng: number }) => lat >= SAUDI.lat[0] && lat <= SAUDI.lat[1] && lng >= SAUDI.lng[0] && lng <= SAUDI.lng[1];

function view(k: StoredKitchen): Kitchen {
  const s = state();
  const { zoneIds, dishIds, ...rest } = k;
  const users = s.users.filter((u) => u.kitchenId === k.id);
  const supervisor = users.filter((u) => u.isActive).sort((a, b) => a.invitedAt.localeCompare(b.invitedAt))[0];
  return {
    ...rest,
    zones: zoneIds.map((id) => ({ id, name: s.zones.get(id) ?? { ar: '—', en: '—' } })),
    dishes: dishIds.flatMap((id) => s.dishes.filter((d) => d.id === id).map(({ id, name, servesPeople, isActive }) => ({ id, name, servesPeople, isActive }))),
    isFullToday: k.todayLoad >= k.dailyCapacity,
    supervisor: supervisor ? { name: supervisor.name } : null,
    usersCount: users.length,
  };
}
const dishView = (d: Omit<Dish, 'kitchensCount'>): Dish => ({ ...d, kitchensCount: state().kitchens.filter((k) => k.dishIds.includes(d.id)).length });
const userView = ({ e164: _e, kitchenId: _k, ...u }: StoredUser): KitchenUser => u;

/** A kitchen body's checks past the shape: names, zones (the coverage mock's), dishes, location. */
async function checkKitchen(body: KitchenPatch, id?: string): Promise<ApiResult<never> | null> {
  const s = state();
  const field = takenField(s.kitchens, body.name, id);
  if (field) return { ok: false, code: 'KITCHEN_NAME_TAKEN', status: 409, details: { field } };
  if (body.zoneIds?.length) {
    const zones = await mockCoverage.list('', 'ar');
    for (const z of zones.ok ? zones.data : []) s.zones.set(z.id, z.name);
    if (body.zoneIds.some((z) => !s.zones.has(z))) return notFound('zoneIds');
  }
  if (body.dishIds?.some((d) => !s.dishes.some((x) => x.id === d))) return notFound('dishIds');
  if (body.location && !inSaudi(body.location)) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'location', constraints: ['isInSaudiArabia'] }] };
  return null;
}

/**
 * §5.4 for the catalog mock's product create and edit: the order-type fields the product takes (a `cooked` one is
 * delivery only), or the API's refusal. No `orderType` in the body keeps the product's (as the API, confirmed by the manager).
 */
type OrderFields = Pick<Product, 'orderType' | 'dish' | 'dishId'>;
export function mockOrderType(body: Pick<ProductContent, 'orderType' | 'dishId' | 'cuttings'>, platform: boolean, live: OrderFields | null): ApiResult<never> | (OrderFields & { fulfilment?: 'delivery' }) {
  const keep: OrderFields = { orderType: live?.orderType ?? 'ready_meat', dish: live?.dish ?? null, dishId: live?.dishId ?? null };
  const { dishId } = body;
  // adha §4.1: an Adha product (sent, or kept) needs the `adha` flag (the flags mock's state) and a cutting style.
  if ((body.orderType ?? keep.orderType) === 'adha') {
    if (!(globalThis as { __flags?: { adha?: boolean } }).__flags?.adha) return { ok: false, code: 'FEATURE_DISABLED', status: 404, details: { feature: 'adha' } };
    if (!body.cuttings.length) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'cuttings', constraints: ['adhaNeedsCutting'] }] };
  }
  if (!body.orderType) return keep;
  const invalid = (constraint: string) => ({ ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'dishId', constraints: [constraint] }] }) as const;
  if (body.orderType !== 'cooked') return dishId ? invalid('isOnlyForCooked') : { orderType: body.orderType, dish: null, dishId: null };
  if (!platform) return { ok: false, code: 'COOKING_PLATFORM_ONLY', status: 422 };
  if (!dishId) return invalid('isRequiredForCooked');
  const d = state().dishes.find((x) => x.id === dishId);
  return d ? { orderType: 'cooked', dish: { id: d.id, name: d.name }, dishId: d.id, fulfilment: 'delivery' } : notFound('dishId');
}

/** The product the cook options belong to, through the catalog mock: NOT_FOUND, or COOKING_PLATFORM_ONLY off JAZLA's ready meat and Adha. */
async function cookable(token: string, id: string): Promise<ApiResult<never> | null> {
  const p = await mockBackends()!.adminCatalog.product(token, 'ar', id);
  if (!p.ok) return p;
  return p.data.vendorId !== MOCK_PLATFORM.id || p.data.orderType === 'cooked' ? { ok: false, code: 'COOKING_PLATFORM_ONLY', status: 422 } : null;
}
const cookingView = (productId: string): ProductCooking => ({
  productId,
  cookOptions: (cookOptions().get(productId) ?? []).flatMap((o) =>
    state().dishes.filter((d) => d.id === o.dishId).map((d) => ({ dishId: d.id, name: d.name, servesPeople: d.servesPeople, extraPriceHalalas: o.extraPriceHalalas, isActive: d.isActive })),
  ),
});

export const mockKitchens: KitchensBackend = {
  async productCooking(token, _l, id) {
    const no = (await refused(token)) ?? (await cookable(token, id));
    return no ?? { ok: true, data: cookingView(id) };
  },
  async setProductCooking(token, _l, id, { cookOptions: rows }) {
    const no = (await refused(token)) ?? (await cookable(token, id));
    if (no) return no;
    const twice = rows.findIndex((r, i) => rows.findIndex((x) => x.dishId === r.dishId) < i);
    if (twice >= 0) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: `cookOptions.${twice}.dishId`, constraints: ['isNotRepeated'] }] };
    if (rows.some((r) => !state().dishes.some((d) => d.id === r.dishId))) return notFound('dishId');
    cookOptions().set(id, rows.map(({ dishId, extraPriceHalalas }) => ({ dishId, extraPriceHalalas })));
    return { ok: true, data: cookingView(id) };
  },
  async list(token, _l, { status, cursor, limit }) {
    const no = await refused(token);
    if (no) return no;
    return { ok: true, data: page(state().kitchens.filter((k) => !status || k.status === status).sort(byName).map(view), cursor, limit) };
  },
  async get(token, _l, id) {
    const no = await refused(token);
    if (no) return no;
    const k = state().kitchens.find((x) => x.id === id);
    return k ? { ok: true, data: view(k) } : notFound();
  },
  async create(token, _l, body) {
    const no = (await refused(token)) ?? (await checkKitchen(body));
    if (no) return no;
    const now = new Date().toISOString();
    const { phone = null, status = 'active', ...rest } = body;
    const k: StoredKitchen = { ...rest, phone, status, id: crypto.randomUUID(), todayLoad: 0, createdAt: now, updatedAt: now };
    state().kitchens.push(k);
    return { ok: true, data: view(k), status: 201 };
  },
  async update(token, _l, id, patch) {
    const no = await refused(token);
    if (no) return no;
    const k = state().kitchens.find((x) => x.id === id);
    if (!k) return notFound();
    const bad = await checkKitchen(patch, id);
    if (bad) return bad;
    Object.assign(k, patch, { updatedAt: new Date().toISOString() });
    return { ok: true, data: view(k) };
  },
  async users(token, _l, id) {
    const no = await refused(token);
    if (no) return no;
    if (!state().kitchens.some((k) => k.id === id)) return notFound();
    return { ok: true, data: { items: state().users.filter((u) => u.kitchenId === id).map(userView) } };
  },
  async addUser(token, _l, id, { name, phone }) {
    const no = await refused(token);
    if (no) return no;
    if (!state().kitchens.some((k) => k.id === id)) return notFound();
    const active = state().users.find((u) => u.e164 === phone && u.isActive);
    if (active) return { ok: false, code: active.kitchenId === id ? 'STAFF_ALREADY_EXISTS' : 'KITCHEN_ACCESS_ALREADY_HELD', status: 409 };
    // The same access row comes back when the phone was here before.
    const old = state().users.find((u) => u.e164 === phone && u.kitchenId === id);
    if (old) return { ok: true, data: userView(Object.assign(old, { name, isActive: true })), status: 201 };
    const u: StoredUser = { id: crypto.randomUUID(), kitchenId: id, e164: phone, name, phone: maskPhone(phone), isActive: true, lastSignInAt: null, invitedAt: new Date().toISOString() };
    state().users.push(u);
    return { ok: true, data: userView(u), status: 201 };
  },
  async updateUser(token, _l, id, userId, { isActive }) {
    const no = await refused(token);
    if (no) return no;
    const u = state().users.find((x) => x.id === userId && x.kitchenId === id);
    if (!u) return notFound();
    if (isActive && state().users.some((x) => x.e164 === u.e164 && x.isActive && x.kitchenId !== id)) return { ok: false, code: 'KITCHEN_ACCESS_ALREADY_HELD', status: 409 };
    u.isActive = isActive;
    return { ok: true, data: userView(u) };
  },
  async dishes(token, _l, { isActive, cursor, limit }) {
    const no = await refused(token);
    if (no) return no;
    return { ok: true, data: page(state().dishes.filter((d) => isActive === undefined || d.isActive === isActive).sort(byName).map(dishView), cursor, limit) };
  },
  async dish(token, _l, id) {
    const no = await refused(token);
    if (no) return no;
    const d = state().dishes.find((x) => x.id === id);
    return d ? { ok: true, data: dishView(d) } : notFound();
  },
  async createDish(token, _l, body: DishBody) {
    const no = await refused(token);
    if (no) return no;
    const field = takenField(state().dishes, body.name);
    if (field) return { ok: false, code: 'DISH_NAME_TAKEN', status: 409, details: { field } };
    const d = { ...body, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    state().dishes.push(d);
    return { ok: true, data: dishView(d), status: 201 };
  },
  async updateDish(token, _l, id, patch) {
    const no = await refused(token);
    if (no) return no;
    const d = state().dishes.find((x) => x.id === id);
    if (!d) return notFound();
    const field = takenField(state().dishes, patch.name, id);
    if (field) return { ok: false, code: 'DISH_NAME_TAKEN', status: 409, details: { field } };
    Object.assign(d, patch);
    return { ok: true, data: dishView(d) };
  },
};
