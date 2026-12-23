import assert from 'node:assert/strict';
import type { Kitchen } from './contract.tmp.ts';
import { byField, dishBody, DishSchema, emptyKitchen, fieldOf, kitchenBody, kitchenDraft, KitchenSchema, kitchenState, maskPhone, todayOf, zodErrors } from './schema.ts';

const zone = '6f1c2a3e-1d2b-4c5d-8e9f-0a1b2c3d4e5f';
const kitchen: Kitchen = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001', name: { ar: 'مطبخ الريان', en: 'Al Rayyan Kitchen' }, city: 'الرياض', address: 'طريق الملك فهد، حي العليا',
  location: { lat: 24.7136, lng: 46.6753 }, phone: '+966551234567', zones: [{ id: zone, name: { ar: 'شمال الرياض', en: 'North Riyadh' } }], dishes: [],
  dailyCapacity: 40, todayLoad: 12, isFullToday: false, status: 'active', supervisor: null, usersCount: 0, createdAt: '2026-12-23T08:00:00.000Z', updatedAt: '2026-12-23T08:00:00.000Z',
};
const errors = (schema: typeof KitchenSchema | typeof DishSchema, v: unknown) => {
  const r = schema.safeParse(v);
  return r.success ? {} : byField(zodErrors(r.error));
};

// The draft round-trips to the same body.
const body = kitchenBody(kitchenDraft(kitchen));
assert.deepEqual(body, { name: kitchen.name, city: 'الرياض', address: kitchen.address, location: kitchen.location, phone: '+966551234567', zoneIds: [zone], dishIds: [], dailyCapacity: 40, status: 'active' });
assert.deepEqual(errors(KitchenSchema, body), {});

// Arabic digits; an empty phone is null; a half-typed one is refused.
const d = { ...emptyKitchen(), nameAr: 'مطبخ', nameEn: 'Kitchen', city: 'جدة', address: 'حي الروضة', lat: '٢١٫٥', lng: '39.17', dailyCapacity: '١٢٠' };
assert.deepEqual(kitchenBody(d).location, { lat: 21.5, lng: 39.17 });
// A pasted map pin with long decimals is rounded to 6 places, not refused.
assert.deepEqual(kitchenBody({ ...d, lat: '24.71365432198765', lng: '-46.6753' }).location, { lat: 24.713654, lng: -46.6753 });
assert.equal(kitchenBody(d).dailyCapacity, 120);
assert.equal(kitchenBody(d).phone, null);
assert.deepEqual(errors(KitchenSchema, kitchenBody(d)), {});
assert.deepEqual(Object.keys(errors(KitchenSchema, kitchenBody({ ...d, phone: '5512' }))), ['phone']);

// Bounds: names 2–80, capacity 1–500, location numbers.
assert.deepEqual(Object.keys(errors(KitchenSchema, kitchenBody({ ...d, nameEn: 'K', dailyCapacity: '501', lat: '' }))).sort(), ['dailyCapacity', 'location', 'name.en']);
assert.deepEqual(Object.keys(errors(KitchenSchema, kitchenBody({ ...d, dailyCapacity: '0', address: 'حي' }))).sort(), ['address', 'dailyCapacity']);
// Saudi Arabia's box (the API's SAUDI_ARABIA_BOUNDS), ends included: Cairo is out.
assert.deepEqual(errors(KitchenSchema, kitchenBody({ ...d, lat: '33', lng: '34' })), {});
assert.deepEqual(Object.keys(errors(KitchenSchema, kitchenBody({ ...d, lat: '30.04', lng: '31.24' }))), ['location']);

// Dishes: cost in SAR → halalas; serves 1–200; names 2–60.
const dish = dishBody({ nameAr: 'مندي لحم', nameEn: 'Lamb mandi', servesPeople: '4', cost: '90', isActive: true });
assert.equal(dish.costHalalas, 9000);
assert.deepEqual(errors(DishSchema, dish), {});
assert.deepEqual(Object.keys(errors(DishSchema, dishBody({ nameAr: 'م', nameEn: 'Lamb mandi', servesPeople: '201', cost: 'x', isActive: true }))).sort(), ['costHalalas', 'name.ar', 'servesPeople']);

// API error paths land on the form's fields.
assert.equal(fieldOf('name.ar'), 'name.ar');
assert.equal(fieldOf('name'), 'name.ar');
assert.equal(fieldOf('location.lng'), 'location');
assert.equal(fieldOf('zoneIds.2'), 'zoneIds');

assert.equal(kitchenState({ status: 'active', isFullToday: false }), 'active');
assert.equal(kitchenState({ status: 'active', isFullToday: true }), 'full');
assert.equal(kitchenState({ status: 'paused', isFullToday: true }), 'paused');
assert.deepEqual(todayOf({ days: [{ date: '2026-12-24', count: 14 }, { date: '2026-12-25', count: 9 }], date: '2026-12-24', kpis: { unassigned: 3, meatPreparing: 5, atKitchen: 4, readyForPickup: 2 }, noKitchen: { count: 3, assignBy: null } }), { tasks: 14, unassigned: 3 });
assert.equal(maskPhone('+966551234567'), '+96655•••4567');
console.log('kitchens: ok');
