// The kitchens contract's bodies and queries (docs/contracts/v11-part3/kitchens.md §2.1, §5.1–§5.3), checked on the page
// and at our routes; error paths are the API's field names, so client and API errors land on the same field. Relative
// imports with extensions: the unit test runs under plain node.
import { z } from 'zod';
import { halalasOf, sarInput } from '../../lib/money.ts';
import { nationalDigits, toE164, toLatin } from '../../lib/phone.ts';
import type { Schemas } from '../../api/client.ts';
import type { CookingSummary } from '../cooking/types.ts';

// The generated client's kitchens, dishes and product cooking DTOs (#126).
export type KitchenStatus = Schemas['KitchenStatus'];
export type Kitchen = Schemas['KitchenResponseDto'];
export type KitchenPage = Schemas['KitchenPageResponseDto'];
export type KitchenBody = Schemas['CreateKitchenDto'];
export type KitchenPatch = Schemas['UpdateKitchenDto'];
export type KitchenUser = Schemas['KitchenUserResponseDto'];
export type KitchenUserList = Schemas['KitchenUserListResponseDto'];
export type NewKitchenUser = Schemas['CreateKitchenUserDto'];
export type KitchenUserPatch = Schemas['UpdateKitchenUserDto'];
export type Dish = Schemas['DishResponseDto'];
export type DishPage = Schemas['DishPageResponseDto'];
export type DishBody = Schemas['CreateDishDto'];
export type DishPatch = Schemas['UpdateDishDto'];
export type ProductDish = Schemas['ProductDishResponseDto'];
export type ProductCooking = Schemas['ProductCookingResponseDto'];
export type CookOption = Schemas['ProductCookOptionResponseDto'];
export type ProductCookingBody = Schemas['ReplaceProductCookingDto'];
/** A product's order type (ProductResponseDto; narrower than the order's OrderType). */
export type OrderType = NonNullable<Schemas['ProductResponseDto']['orderType']>;

export const KITCHEN_STATUSES = ['active', 'paused'] as const satisfies readonly KitchenStatus[];

/** §2.1 bounds. */
export const KITCHEN = { name: [2, 80], city: [2, 60], address: [5, 200], capacity: [1, 500] } as const;
/** The API's SAUDI_ARABIA_BOUNDS (KitchenLocationDto, `isInSaudiArabia`), ends included. */
export const SAUDI = { lat: [16, 33], lng: [34, 56] } as const;
export const DISH = { name: [2, 60], serves: [1, 200], cost: [0, 10_000_000] } as const;

const text = ([min, max]: readonly [number, number]) => z.string().trim().min(min).max(max);
const names = (r: readonly [number, number]) => z.object({ ar: text(r), en: text(r) });
const ids = z.array(z.uuid()).max(200);
const e164 = z.string().regex(/^\+9665\d{8}$/);
const cursor = z.string().max(200).optional();
const limit = z.coerce.number().int().min(1).max(50).optional();

export const KitchenSchema = z.object({
  name: names(KITCHEN.name),
  city: text(KITCHEN.city),
  address: text(KITCHEN.address),
  location: z.object({ lat: z.number().min(SAUDI.lat[0]).max(SAUDI.lat[1]), lng: z.number().min(SAUDI.lng[0]).max(SAUDI.lng[1]) }),
  phone: e164.nullable().optional(),
  zoneIds: ids,
  dishIds: ids,
  dailyCapacity: z.int().min(KITCHEN.capacity[0]).max(KITCHEN.capacity[1]),
  status: z.enum(KITCHEN_STATUSES).optional(),
}) satisfies z.ZodType<KitchenBody, unknown>;
export const KitchenPatchSchema = KitchenSchema.partial() satisfies z.ZodType<KitchenPatch, unknown>;
export const KitchenQuerySchema = z.object({ status: z.enum(KITCHEN_STATUSES).optional(), cursor, limit });

export const DishSchema = z.object({
  name: names(DISH.name),
  servesPeople: z.int().min(DISH.serves[0]).max(DISH.serves[1]),
  costHalalas: z.int().min(DISH.cost[0]).max(DISH.cost[1]),
  isActive: z.boolean(),
}) satisfies z.ZodType<DishBody, unknown>;
export const DishPatchSchema = DishSchema.partial() satisfies z.ZodType<DishPatch, unknown>;
export const DishQuerySchema = z.object({ isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(), cursor, limit });

// §5.4: the admin product create/edit's extra fields (the API checks `cooked` ⇔ `dishId` and the platform rule).
export const ORDER_TYPES = ['ready_meat', 'cooked', 'adha'] as const satisfies readonly OrderType[];
export const OrderTypeShape = { orderType: z.enum(ORDER_TYPES).optional(), dishId: z.uuid().nullable().optional() };
/** adha §4.1: a vendor's product type; `cooked` goes on for the API's COOKING_PLATFORM_ONLY. No dish: a vendor sends none. */
export const VendorOrderTypeShape = { orderType: z.enum(ORDER_TYPES).optional() };
export const COOK_EXTRA = [0, 10_000_000] as const;
/** ReplaceProductCookingDto's `maxItems`. */
export const COOK_OPTIONS_MAX = 30;
export const ProductCookingSchema = z.object({
  cookOptions: z
    .array(z.object({ dishId: z.uuid(), extraPriceHalalas: z.int().min(COOK_EXTRA[0]).max(COOK_EXTRA[1]) }))
    .max(COOK_OPTIONS_MAX)
    .superRefine((rows, ctx) => rows.forEach((r, i) => rows.findIndex((x) => x.dishId === r.dishId) < i && ctx.addIssue({ code: 'custom', path: [i, 'dishId'], message: 'duplicate' }))),
}) satisfies z.ZodType<ProductCookingBody, unknown>;

export const KitchenUserSchema = z.object({ name: text([2, 80]), phone: e164 }) satisfies z.ZodType<NewKitchenUser, unknown>;
export const KitchenUserPatchSchema = z.object({ isActive: z.boolean() }) satisfies z.ZodType<KitchenUserPatch, unknown>;

/** Field → constraint name (the first issue of each field), as catalog/client.ts `fieldErrors` reads the API's. */
export type FieldErrors = Record<string, string>;
export const zodErrors = (e: z.ZodError): FieldErrors => Object.fromEntries(e.issues.map((i) => [i.path.join('.'), i.code === 'custom' ? i.message : i.code]).reverse());

/** The form field an error path belongs to: `name.ar` / `name.en`, else the first segment (`location.lat` → `location`). */
export const fieldOf = (path: string) => (/^name\.(ar|en)/.test(path) ? path.slice(0, 7) : path === 'name' ? 'name.ar' : path.split('.')[0]!);
/** Errors keyed by form field, the first one kept. */
export const byField = (errors: FieldErrors): FieldErrors => {
  const out: FieldErrors = {};
  for (const [k, v] of Object.entries(errors)) out[fieldOf(k)] ??= v;
  return out;
};

const latin = (s: string) => toLatin(s).trim().replace('٫', '.');
/** A typed whole number, or NaN (refused by the schema). Arabic digits accepted. */
const intOf = (s: string) => (/^\d{1,9}$/.test(latin(s)) ? Number(latin(s)) : NaN);
/** A typed coordinate, or NaN; any number of decimals, rounded to 6 places (about 10 cm). */
const decimalOf = (s: string) => (/^-?\d{1,3}(\.\d+)?$/.test(latin(s)) ? Math.round(Number(latin(s)) * 1e6) / 1e6 : NaN);

/** What the kitchen form edits: numbers as typed, the phone as its national digits. */
export type KitchenDraft = {
  nameAr: string; nameEn: string; city: string; address: string; lat: string; lng: string; phone: string;
  zoneIds: string[]; dishIds: string[]; dailyCapacity: string; status: KitchenStatus;
};
export const emptyKitchen = (): KitchenDraft => ({ nameAr: '', nameEn: '', city: '', address: '', lat: '', lng: '', phone: '', zoneIds: [], dishIds: [], dailyCapacity: '', status: 'active' });
export const kitchenDraft = (k: Kitchen): KitchenDraft => ({
  nameAr: k.name.ar, nameEn: k.name.en, city: k.city, address: k.address, lat: String(k.location.lat), lng: String(k.location.lng),
  phone: k.phone ? nationalDigits(k.phone) : '', zoneIds: k.zones.map((z) => z.id), dishIds: k.dishes.map((d) => d.id),
  dailyCapacity: String(k.dailyCapacity), status: k.status,
});
/** The request body; a typed but incomplete phone stays as typed so the schema refuses it, an empty one is null. */
export const kitchenBody = (d: KitchenDraft): KitchenBody => ({
  name: { ar: d.nameAr, en: d.nameEn }, city: d.city, address: d.address, location: { lat: decimalOf(d.lat), lng: decimalOf(d.lng) },
  phone: d.phone.trim() ? (toE164(d.phone) ?? d.phone) : null, zoneIds: d.zoneIds, dishIds: d.dishIds, dailyCapacity: intOf(d.dailyCapacity), status: d.status,
});

/** What the dish dialog edits: the cost in SAR as typed. */
export type DishDraft = { nameAr: string; nameEn: string; servesPeople: string; cost: string; isActive: boolean };
export const emptyDish = (): DishDraft => ({ nameAr: '', nameEn: '', servesPeople: '', cost: '', isActive: true });
export const dishDraft = (d: Dish): DishDraft => ({ nameAr: d.name.ar, nameEn: d.name.en, servesPeople: String(d.servesPeople), cost: sarInput(d.costHalalas), isActive: d.isActive });
export const dishBody = (d: DishDraft): DishBody => ({
  name: { ar: d.nameAr, en: d.nameEn }, servesPeople: intOf(d.servesPeople), costHalalas: halalasOf(d.cost) ?? NaN, isActive: d.isActive,
});

/** The list badge: paused wins, then full today, else active (`isFullToday` is a flag, never a status). */
export const kitchenState = (k: Pick<Kitchen, 'status' | 'isFullToday'>) => (k.status === 'paused' ? 'paused' : k.isFullToday ? 'full' : 'active');

/** The «مهام الطبخ اليوم» card: the summary day's count and its unassigned jobs. */
export const todayOf = (s: CookingSummary) => ({ tasks: s.days.find((d) => d.date === s.date)?.count ?? 0, unassigned: s.kpis.unassigned });

/** «+96655•••4567» from «+966551234567», as the API masks a kitchen user's phone. */
export const maskPhone = (e164: string) => `+966${e164.slice(4, 6)}•••${e164.slice(-4)}`;
