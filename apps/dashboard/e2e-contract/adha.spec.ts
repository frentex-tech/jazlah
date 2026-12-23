import { readFile } from 'node:fs/promises';
import type { Schemas } from '../src/api/client';
import { follow } from '../e2e/helpers';
import { pick } from '../e2e/pickers';
import { clientSettings } from './fixtures';
import { error, expect, signInAs, test } from './stub';

// The Eid al-Adha season for the admin (#132) on the real build: GET/PUT /v1/admin/adha-season, …/cutting-styles,
// …/board and …/days/{date}/export. The replies are docs/contracts/v11-part3/adha.md's JSON (as backend.mock.ts), typed by schema.d.ts.

const SEASON_PATH = '/v1/admin/adha-season';
const BOARD_PATH = '/v1/admin/adha-season/board';
const EXPORT_PATH = '/v1/admin/adha-season/days/2027-05-16/export';
// §5.1, exactly.
const AR = { available: 'متاح', almost_full: 'قارب على الامتلاء', full: 'مكتمل' };
const QUARTERS = { id: '0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21', name: { ar: 'أرباع', en: 'Quarters' } };
const CUTS: Schemas['AdhaCuttingStyleListResponseDto'] = {
  items: [QUARTERS, { id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', name: { ar: 'مفروم', en: 'Minced' } }],
};
const RAYAN = '7e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b';

/** §2.1's season cut to one day, one slot and one cut. */
const SEASON: Schemas['AdhaSeasonResponseDto'] = {
  id: '6f1c2a8e-3b4d-4e5f-9a0b-1c2d3e4f5a6b', hijriYear: 1448, isActive: false, phase: 'closed',
  bookingOpensAt: '2027-04-25T21:00:00.000Z', earlyBookingEndsAt: '2027-05-05T20:59:59.000Z', lastBookingDate: '2027-05-15', eidDate: '2027-05-16', cancelUntilHoursBefore: 48,
  days: [{
    date: '2027-05-16', label: { ar: 'يوم العيد', en: 'Eid day' }, hijriDay: 10, methods: 'both', cookingAllowed: false, allowedCuts: [QUARTERS],
    slots: [{ id: 'a1b2c3d4-0000-4000-8000-000000000001', start: '07:00', end: '11:00', capacity: 30 }], capacity: 30,
  }],
  updatedAt: '2026-12-20T09:00:00.000Z', updatedBy: { id: 'c0ffee00-1111-4222-8333-444455556666', name: 'سارة' },
};

/** §5.1's board. */
const BOARD: Schemas['AdhaBoardResponseDto'] = {
  hijriYear: 1448, phase: 'direct', thresholds: { almostFullPercent: 80 }, vendorCount: 2,
  days: [{
    date: '2027-05-16', label: { ar: 'يوم العيد', en: 'Eid day' }, hijriDay: 10, booked: 88, capacity: 100, percent: 88, status: 'almost_full',
    slots: [
      {
        id: 'a1b2c3d4-0000-4000-8000-000000000001', start: '07:00', end: '11:00', booked: 60, capacity: 60, percent: 100, status: 'full',
        byMeatType: [
          { meatTypeId: '11111111-1111-4111-8111-111111111111', name: { ar: 'نعيمي', en: 'Naeemi' }, count: 52 },
          { meatTypeId: '22222222-2222-4222-8222-222222222222', name: { ar: 'حاشي', en: 'Young camel' }, count: 8 },
        ],
      },
      {
        id: 'a1b2c3d4-0000-4000-8000-000000000002', start: '13:00', end: '17:00', booked: 28, capacity: 40, percent: 70, status: 'available',
        byMeatType: [{ meatTypeId: '11111111-1111-4111-8111-111111111111', name: { ar: 'نعيمي', en: 'Naeemi' }, count: 28 }],
      },
    ],
    vendors: [
      { vendorId: RAYAN, name: 'ملحمة الريان', booked: 38, capacity: 50, percent: 76, status: 'available' },
      { vendorId: '8a2b3c4d-5e6f-4a7b-9c8d-1e2f3a4b5c6d', name: 'جزلة', booked: 50, capacity: 50, percent: 100, status: 'full' },
    ],
  }],
};
/** The board as the API narrows it to one vendor (`vendorId`): its own figures, its row only. */
const RAYAN_BOARD: Schemas['AdhaBoardResponseDto'] = {
  ...BOARD, vendorCount: 1,
  days: BOARD.days.map((d) => ({ ...d, booked: 38, capacity: 50, percent: 76, status: 'available', vendors: d.vendors.filter((v) => v.vendorId === RAYAN) })),
};

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { adha: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  api.on('get', '/v1/admin/adha-season/cutting-styles', 200, CUTS);
});

test('the season reads AdhaSeasonResponseDto into the form, a save sends ReplaceAdhaSeasonDto and shows its answer', async ({ page, api }) => {
  api.on('get', SEASON_PATH, 200, SEASON);
  api.on('put', SEASON_PATH, 200, ({ body }) => ({
    ...SEASON, hijriYear: body.hijriYear,
    days: SEASON.days.map((d) => ({ ...d, slots: d.slots.map((s) => ({ ...s, capacity: body.days[0]!.slots[0]!.capacity })), capacity: body.days[0]!.slots[0]!.capacity })),
  }));
  await page.goto('/admin/adha');
  await expect(page.getByRole('heading', { level: 1, name: 'إعدادات الأضحى 1448' })).toBeVisible();
  await expect(page.getByLabel('السنة الهجرية')).toHaveValue('1448');
  await expect(page.getByLabel('يوم العيد المتوقع')).toHaveAttribute('data-value', '2027-05-16');
  await expect(page.getByLabel('آخر يوم للحجز')).toHaveAttribute('data-value', '2027-05-15');
  await expect(page.getByLabel('السعة', { exact: true })).toHaveValue('30');
  await expect(page.getByRole('checkbox', { name: 'أرباع' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'مفروم' })).not.toBeChecked();
  await expect(page.getByRole('radio', { name: 'توصيل واستلام' })).toBeChecked();

  await page.getByLabel('السنة الهجرية').fill('1449');
  await page.getByLabel('السعة', { exact: true }).fill('45');
  await page.getByRole('button', { name: 'حفظ الإعدادات' }).click();
  await expect(page.getByRole('status').getByText('حُفظت إعدادات الأضحى').last()).toBeVisible();
  // The title follows the saved season, not the draft: the PUT's answer is on screen without another GET.
  await expect(page.getByRole('heading', { level: 1, name: 'إعدادات الأضحى 1449' })).toBeVisible();
  await expect(page.getByLabel('السعة', { exact: true })).toHaveValue('45');
  const { bookingOpensAt, earlyBookingEndsAt, lastBookingDate, eidDate, cancelUntilHoursBefore } = SEASON;
  expect(api.callsTo('put', SEASON_PATH).map((c) => c.body)).toEqual([{
    bookingOpensAt, earlyBookingEndsAt, lastBookingDate, eidDate, cancelUntilHoursBefore, hijriYear: 1449, // the saved instants stay as they were: their days did not change
    days: SEASON.days.map((d) => ({ date: d.date, methods: 'both', cookingAllowed: false, allowedCutIds: [QUARTERS.id], slots: [{ start: '07:00', end: '11:00', capacity: 45 }] })),
  }]);
  expect(api.callsTo('get', SEASON_PATH)).toHaveLength(1);
});

test('the board reads AdhaBoardResponseDto: the day, its slots per meat type and its vendors; a vendor re-reads it with `vendorId`', async ({ page, api }) => {
  api.on('get', SEASON_PATH, 200, SEASON);
  api.on('get', BOARD_PATH, 200, ({ query }) => (query.get('vendorId') === RAYAN ? RAYAN_BOARD : BOARD));
  await page.goto('/admin/adha');
  await follow(page, page.getByRole('main').getByRole('link', { name: 'حجوزات الأيام' }), /\/admin\/adha\/board$/);
  await expect(page.getByRole('heading', { level: 1, name: 'لوحة الأيام' })).toBeVisible();
  const main = page.getByRole('main');
  const eid = main.getByRole('button', { name: /يوم العيد/ });
  await expect(eid).toContainText('88 / 100');
  await expect(eid).toContainText('88%');
  await expect(eid).toContainText(AR.almost_full);
  await expect(eid).toContainText('الأحد');

  const slots = page.getByRole('table', { name: /الفترات/ });
  await expect(slots.getByRole('columnheader', { name: 'نعيمي' })).toBeVisible();
  await expect(slots.getByRole('columnheader', { name: 'حاشي' })).toBeVisible();
  const full = slots.getByRole('row').filter({ hasText: AR.full });
  for (const v of ['60', '100%', '52', '8']) await expect(full.getByRole('cell', { name: v, exact: true }).first()).toBeVisible();
  const open = slots.getByRole('row').filter({ hasText: AR.available });
  for (const v of ['28', '40', '70%']) await expect(open.getByRole('cell', { name: v, exact: true }).first()).toBeVisible();
  await expect(open.getByRole('cell', { name: '8', exact: true })).toHaveCount(0); // no حاشي in this slot

  const vendors = page.getByRole('table', { name: 'المتاجر · متجران' });
  const rayan = vendors.getByRole('row').filter({ hasText: 'ملحمة الريان' });
  for (const v of ['38', '50', '76%']) await expect(rayan.getByRole('cell', { name: v, exact: true }).first()).toBeVisible();
  await expect(rayan).toContainText(AR.available);
  await expect(vendors.getByRole('row').filter({ hasText: 'جزلة' })).toContainText(AR.full);
  expect(api.callsTo('get', BOARD_PATH)[0]?.query.toString()).toBe('');

  await pick(page.getByRole('combobox', { name: 'المتجر' }), { label: 'ملحمة الريان' });
  await expect.poll(() => api.callsTo('get', BOARD_PATH).at(-1)?.query.get('vendorId')).toBe(RAYAN);
  await expect(eid).toContainText('38 / 50');
  await expect(page.getByRole('table', { name: 'المتاجر · متجر واحد' }).getByRole('row').filter({ hasText: 'جزلة' })).toHaveCount(0);
});

test('the export sends `lang` and `format`, and the browser saves the API content under its fileName', async ({ page, api }) => {
  const file: Schemas['AdhaExportResponseDto'] = { fileName: 'jazlah-adha-2027-05-16.csv', content: 'الفترة,رقم الطلب\r\n07:00,JZ-270516-0001' };
  api.on('get', BOARD_PATH, 200, BOARD);
  api.on('get', '/v1/admin/adha-season/days/{date}/export', 200, file);
  await page.goto('/admin/adha/board');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'تصدير اليوم' }).click();
  const saved = await download;
  expect(saved.suggestedFilename()).toBe(file.fileName);
  expect(await readFile(await saved.path(), 'utf8')).toBe(`\uFEFF${file.content}`); // the BOM Excel needs
  await expect(page.getByRole('status').getByText('صُدّرت قائمة الذبح').last()).toBeVisible();
  const [call] = api.callsTo('get', EXPORT_PATH);
  expect(Object.fromEntries(call!.query)).toEqual({ lang: 'ar', format: 'csv' });
});

test('an export answering 403 PERMISSION_DENIED shows the denied toast; the board answering 404 FEATURE_DISABLED shows the disabled state', async ({ page, api }) => {
  api.on('get', BOARD_PATH, 200, BOARD);
  api.on('get', '/v1/admin/adha-season/days/{date}/export', 403, error('PERMISSION_DENIED'));
  await page.goto('/admin/adha/board');
  await page.getByRole('button', { name: 'تصدير اليوم' }).click();
  await expect(page.getByRole('status').getByText('ليست لديك صلاحية').last()).toBeVisible();
  await expect(page.getByRole('button', { name: /يوم العيد/ })).toContainText('88 / 100'); // the board stays
  expect(api.callsTo('get', EXPORT_PATH)).toHaveLength(1);

  // The flag goes off mid-session: the next read answers FEATURE_DISABLED.
  api.on('get', BOARD_PATH, 404, error('FEATURE_DISABLED', { feature: 'adha' }));
  await pick(page.getByRole('combobox', { name: 'المتجر' }), { label: 'ملحمة الريان' });
  await expect(page.getByText('ميزة الأضحى متوقفة من الإعدادات.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'تصدير اليوم' })).toHaveCount(0);
  await expect(page.getByRole('table')).toHaveCount(0);
});
