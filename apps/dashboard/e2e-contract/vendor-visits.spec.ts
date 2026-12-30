import type { components } from '../src/api/schema';
import { addDays } from '../src/lib/date';
import { clientSettings, riyadh, vendorProfile } from './fixtures';
import { error, expect, signInAs, test, TOKEN } from './stub';

// #168 part A on the real build: the vendor visits calls (visits.md §5.3) and the animal register/cancel (animals.md §3.2)
// through the generated client, against a stub typed by schema.d.ts. The screens themselves are covered on the mocks
// (e2e/vendor-visits.spec.ts); this proves the wire: paths, queries, bodies and error codes.
type S = components['schemas'];
const ID = '5a000000-0000-4000-8000-000000000001';
const today = riyadh(0);

const booking = (over: Partial<S['VendorVisitBookingResponseDto']> = {}): S['VendorVisitBookingResponseDto'] => ({
  id: ID, number: 'VS-4821', status: 'booked', date: today, start: '16:00', end: '17:00',
  startsAt: `${today}T13:00:00.000Z`, endsAt: `${today}T14:00:00.000Z`, visitors: 3,
  feeHalalas: 5000, feeCreditAvailable: true, feeCreditHalalas: 5000, paidWith: 'card', feePaidAt: `${today}T08:00:00.000Z`,
  cancelledBy: null, cancelReason: null, refundHalalas: null, refundStatus: null, bookedAt: `${today}T08:00:00.000Z`,
  checkedInAt: null, completedAt: null, cancelledAt: null, noShowAt: null, createdAt: `${today}T08:00:00.000Z`,
  customer: { id: '5c000000-0000-4000-8000-000000000011', name: 'محمد العتيبي', phone: '+966500000011' },
  feePaid: true, allowedActions: ['check_in', 'cancel'],
  ...over,
});

const calendar = (from: string, to: string): S['VendorVisitCalendarResponseDto'] => {
  const days: S['VisitCalendarDayResponseDto'][] = [];
  for (let d = from; d <= to; d = addDays(d, 1))
    days.push({ date: d, source: 'default', closed: false, slots: [{ start: '16:00', end: '17:00', capacity: 20, booked: d === today ? 3 : 0, remaining: d === today ? 17 : 20 }], keptBookings: 0, bookings: d === today ? 1 : 0 });
  return { days };
};

const visitSettings = (over: Partial<S['VendorVisitSettingsResponseDto']> = {}): S['VendorVisitSettingsResponseDto'] => ({
  vendorId: '6f1c1b1e-1111-4111-8111-000000000001', visitsEnabled: true, visitFeeHalalas: 5000, feeCreditAvailable: true, offered: true,
  farm: { latitude: 24.7136, longitude: 46.6753, address: 'الرياض، طريق الخرج', instructions: { ar: 'ادخل من البوابة الشمالية.', en: null }, phone: '+966500000001', directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753' },
  ...over,
});

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { visits: true }));
  api.on('get', '/v1/vendor/profile', 200, vendorProfile());
});

test('the week: GET visit-slots and visits for the shown Saturday–Friday, the booking with its number', async ({ page, api }) => {
  api.on('get', '/v1/vendor/visit-slots', 200, (c) => calendar(c.query.get('from')!, c.query.get('to')!));
  api.on('get', '/v1/vendor/visits', 200, { items: [booking()], nextCursor: null });
  await page.goto('/vendor/visits');
  await expect(page.getByRole('tabpanel').getByRole('link', { name: /4:00 م · محمد العتيبي/ })).toContainText('VS-4821');

  const slots = api.callsTo('get', '/v1/vendor/visit-slots')[0]!.query;
  const from = slots.get('from')!;
  expect(new Date(`${from}T00:00:00Z`).getUTCDay()).toBe(6); // Saturday
  expect(slots.get('to')).toBe(addDays(from, 6));
  const list = api.callsTo('get', '/v1/vendor/visits')[0]!.query;
  expect(list.get('from')).toBe(from);
  expect(list.get('to')).toBe(addDays(from, 6));
  expect(list.get('status')?.split(',').sort()).toEqual(['booked', 'checked_in', 'completed', 'no_show']);
});

test('live (QA P5U-1): visit.booked and visit.cancelled on the API socket re-read the week without a reload', async ({ page, api }) => {
  let items: S['VendorVisitBookingResponseDto'][] = [];
  api.realtime();
  api.on('get', '/v1/vendor/visit-slots', 200, (c) => calendar(c.query.get('from')!, c.query.get('to')!));
  api.on('get', '/v1/vendor/visits', 200, () => ({ items, nextCursor: null }));
  await page.goto('/vendor/visits');
  const panel = page.getByRole('tabpanel');
  await expect(panel).toContainText('ما فيه حجوزات في هذا اليوم.');
  // The dashboard's server joined the API socket with the session's own access token (never the browser).
  await expect.poll(() => api.handshakes).toEqual([TOKEN.vendor]);

  items = [booking()];
  const event = { bookingId: ID, vendorId: '6f1c1b1e-1111-4111-8111-000000000001', date: today, start: '16:00', end: '17:00', visitors: 3 };
  api.emit('visit.booked', { ...event, status: 'booked' });
  await expect(panel.getByRole('link', { name: /4:00 م · محمد العتيبي/ })).toContainText('VS-4821'); // well inside the 15 s poll

  items = [];
  api.emit('visit.cancelled', { ...event, status: 'cancelled', cancelledBy: 'customer' });
  await expect(panel).toContainText('ما فيه حجوزات في هذا اليوم.');
});

test('a relay socket stuck in "connecting" lets the poll run (QA P5U-1)', async ({ page, api }) => {
  test.setTimeout(60_000);
  let items: S['VendorVisitBookingResponseDto'][] = [];
  api.realtime('stall');
  api.on('get', '/v1/vendor/visit-slots', 200, (c) => calendar(c.query.get('from')!, c.query.get('to')!));
  api.on('get', '/v1/vendor/visits', 200, () => ({ items, nextCursor: null }));
  await page.goto('/vendor/visits');
  const panel = page.getByRole('tabpanel');
  await expect(panel).toContainText('ما فيه حجوزات في هذا اليوم.');
  items = [booking()];
  // No event ever comes: after the relay's 10 s the stream ends and the poll re-reads at once.
  await expect(panel.getByRole('link', { name: /4:00 م · محمد العتيبي/ })).toContainText('VS-4821', { timeout: 25_000 });
});

test('the detail: check-in POSTs and shows what it answered; cancel sends the reason', async ({ page, api }) => {
  api.on('get', '/v1/vendor/visits/{id}', 200, booking());
  api.on('post', '/v1/vendor/visits/{id}/check-in', 200, booking({ status: 'checked_in', checkedInAt: new Date().toISOString(), allowedActions: ['cancel'] }));
  api.on('post', '/v1/vendor/visits/{id}/cancel', 200, booking({ status: 'cancelled', cancelledBy: 'vendor', cancelReason: 'ظرف طارئ', cancelledAt: new Date().toISOString(), allowedActions: [] }));
  await page.goto(`/vendor/visits/${ID}`);
  await expect(page.getByRole('heading', { level: 1, name: 'حجز زيارة VS-4821' })).toBeVisible();

  await page.getByRole('button', { name: 'تسجيل الحضور' }).click();
  await expect(page.getByRole('button', { name: 'تسجيل الحضور' })).toHaveCount(0);
  expect(api.callsTo('post', `/v1/vendor/visits/${ID}/check-in`)).toHaveLength(1);

  await page.getByRole('button', { name: 'إلغاء الزيارة' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('سبب الإلغاء').fill('ظرف طارئ');
  await dialog.getByRole('button', { name: 'إلغاء الزيارة' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: /إلغاء الزيارة|تسجيل الحضور|لم يحضر/ })).toHaveCount(0);
  expect(api.callsTo('post', `/v1/vendor/visits/${ID}/cancel`)[0]?.body).toEqual({ reason: 'ظرف طارئ' });
});

test('settings: PUT sends halalas and the arrival instructions, null when both are empty', async ({ page, api }) => {
  api.on('get', '/v1/vendor/visit-settings', 200, visitSettings());
  api.on('put', '/v1/vendor/visit-settings', 200, (c) => visitSettings({ ...c.body, farm: c.body.farm && { ...c.body.farm, instructions: c.body.farm.instructions ?? null, phone: '+966500000001', directionsUrl: 'https://maps' } } as Partial<S['VendorVisitSettingsResponseDto']>));
  await page.goto('/vendor/visits/settings');
  await page.getByLabel(/^الرسوم \(/).fill('75');
  await page.getByLabel('تعليمات الوصول (عربي)').fill('');
  await page.getByRole('button', { name: 'حفظ الإعدادات' }).click();
  await expect(page.getByText('تم حفظ إعدادات الزيارات.')).toBeVisible();
  expect(api.callsTo('put', '/v1/vendor/visit-settings')[0]?.body).toMatchObject({
    visitFeeHalalas: 7500, feeCreditAvailable: true, farm: { latitude: 24.7136, longitude: 46.6753, instructions: null },
  });
});

test('closing a day PUTs the date override; a store without visits enabled sees the notice', async ({ page, api }) => {
  api.on('get', '/v1/vendor/visit-slots', 200, (c) => calendar(c.query.get('from')!, c.query.get('to')!));
  api.on('get', '/v1/vendor/visits', 200, { items: [], nextCursor: null });
  api.on('put', '/v1/vendor/visit-slots/dates/{date}', 200, { weekdays: [], dates: [], defaults: { sun: [], mon: [], tue: [], wed: [], thu: [], fri: [], sat: [] } });
  await page.goto('/vendor/visits');
  await page.getByRole('tabpanel').getByRole('button', { name: 'إغلاق اليوم' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'إغلاق اليوم' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  const put = api.callsTo('put', `/v1/vendor/visit-slots/dates/${today}`);
  expect(put[0]?.body).toEqual({ closed: true, slots: [] });

  api.on('get', '/v1/vendor/visit-slots', 403, error('VISITS_NOT_ENABLED'));
  api.on('get', '/v1/vendor/visits', 403, error('VISITS_NOT_ENABLED'));
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: 'الزيارات مو مفعّلة لمتجرك' })).toBeVisible();
});

test('register an animal: POST sends halalas and the ids; a taken tag shows on its field', async ({ page, api }) => {
  const product = { id: '5d000000-0000-4000-8000-000000000001', nameAr: 'نعيمي', nameEn: 'Naimi', sizes: [{ id: '5f000000-0000-4000-8000-000000000002', nameAr: 'ثني', nameEn: 'Thani' }] };
  const checkedIn = booking({ status: 'checked_in', checkedInAt: `${today}T13:05:00.000Z`, allowedActions: ['cancel'] });
  api.on('get', '/v1/vendor/visits/{id}', 200, { ...checkedIn, animals: [] });
  api.on('get', '/v1/vendor/animals/products', 200, { items: [product] });
  api.on('post', '/v1/vendor/visits/{bookingId}/animals', 409, error('ANIMAL_TAG_TAKEN'));
  await page.goto(`/vendor/visits/${ID}/animal`);
  await expect(page.getByRole('heading', { level: 1, name: 'تسجيل حيوان' })).toBeVisible();
  await page.getByRole('radio', { name: 'نعيمي' }).click();
  await expect(page.getByRole('radio', { name: 'ثني' })).toHaveAttribute('aria-checked', 'true');
  await page.getByLabel('رقم الأذن').fill('SA-4471');
  await page.getByLabel(/^السعر \(/).fill('1500.5');
  await page.getByLabel(/^العربون \(/).fill('300');
  await page.getByRole('button', { name: 'تسجيل الحيوان' }).click();
  await expect(page.getByText('رقم الأذن مستخدم لحيوان آخر.')).toBeVisible();
  expect(api.callsTo('post', `/v1/vendor/visits/${ID}/animals`)[0]?.body).toEqual({
    productId: product.id, sizeId: product.sizes[0]!.id, tagNumber: 'SA-4471', agreedPriceHalalas: 150050, depositHalalas: 30000,
  });
});

test('the page is not found while the flag is off, and nothing is asked of the API', async ({ page, api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  await page.goto('/vendor/visits');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
  expect(api.calls.filter((c) => c.path.startsWith('/v1/vendor/visit'))).toHaveLength(0);
});
