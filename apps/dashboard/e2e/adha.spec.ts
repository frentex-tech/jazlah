import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick, pickDate } from './pickers';

// #132 ADH-DSH-1, written from docs/contracts/v11-part3/adha.md (not from the code). The mock serves the contract's
// examples: the board's day 2027-05-16 (a Sunday, «يوم العيد»: 88 / 100, 88%, almost_full) with its two slots and two
// vendors, and the cutting style «أرباع». One mock store for the run (one worker, CI retries once on the same server):
// a test that needs a season PUTs the baseline itself first, and the activation test starts and ends inactive.

// UI text the contract doesn't fix (Figma copy where it exists). Align these with the screens if they differ.
const UI = {
  nav: 'الأضحى',
  navEn: 'Eid al-Adha',
  title: /^إعدادات الأضحى/, // «إعدادات الأضحى {year}»
  boardTitle: 'لوحة الأيام',
  settingsTab: 'الإعدادات',
  boardTab: 'حجوزات الأيام',
  hijriYear: 'السنة الهجرية',
  bookingOpens: 'بداية الحجز المبكر',
  earlyEnds: 'نهاية الحجز المبكر',
  lastBooking: 'آخر يوم للحجز',
  eidDate: 'يوم العيد المتوقع',
  addDay: 'إضافة يوم',
  dayDate: 'تاريخ اليوم',
  addSlot: 'إضافة فترة',
  slotFrom: 'من',
  slotTo: 'إلى',
  capacity: 'السعة',
  methodBoth: 'توصيل واستلام',
  cooking: 'السماح بالطبخ',
  save: 'حفظ الإعدادات',
  saved: 'حُفظت إعدادات الأضحى',
  capacityError: 'أدخل سعة صحيحة من 1 إلى 10000',
  afterLastDayError: 'يجب ألا يتجاوز آخر يوم في الموسم', // §2.2 afterLastDay
  activeSwitch: 'تفعيل الموسم',
  activateConfirm: 'تفعيل',
  deactivateConfirm: 'إيقاف',
  cancel: 'إلغاء',
  noDaysError: 'لا يمكن التفعيل: أضف يومًا واحدًا على الأقل، ولكل يوم فترة، ثم احفظ.', // ADHA_SEASON_NO_DAYS
  slotsTable: /الفترات/, // «{day} · الفترات»
  vendorsTable: /المتاجر/, // «المتاجر · متجران»
  export: 'تصدير اليوم',
  notFound: 'الصفحة غير موجودة', // existing convention (charity, loyalty, occasions)
  denied: 'ليست لديك صلاحية', // existing convention (orders, occasions)
} as const;

// §5.1, exactly.
const AR = { available: 'متاح', almost_full: 'قارب على الامتلاء', full: 'مكتمل' };
const EN = { available: 'Available', almost_full: 'Almost full', full: 'Full' };
const ISO_DAY = /\d{4}-\d{2}-\d{2}/;
const QUARTERS = { id: '0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21', ar: 'أرباع' };
// §2.2's example cut to one day with one slot: the season the form tests save and expect back.
const BASELINE = {
  hijriYear: 1448,
  bookingOpensAt: '2027-04-25T21:00:00.000Z',
  earlyBookingEndsAt: '2027-05-05T20:59:59.000Z',
  lastBookingDate: '2027-05-15',
  eidDate: '2027-05-16',
  cancelUntilHoursBefore: 48,
  days: [{ date: '2027-05-16', methods: 'both', cookingAllowed: false, allowedCutIds: [QUARTERS.id], slots: [{ start: '07:00', end: '11:00', capacity: 30 }] }],
};

async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adha: v }) })).ok, on);
}
/** A JSON call to our BFF from the page (same origin): the status and the error code. */
const call = (page: Page, method: string, url: string, body?: unknown) =>
  page.evaluate(async ({ method, url, body }) => {
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.status, code: ((await res.json().catch(() => null)) as { code?: string } | null)?.code };
  }, { method, url, body });
const post = (page: Page, url: string, body?: unknown) => call(page, 'POST', url, body);
// BFF paths mirror the API's /v1/admin/adha-season routes (guessed: align with the route files).
const SEASON = '/api/admin/adha-season';
/** Each value is a whole cell of the row (so '8' can't match inside '88'). */
async function cells(row: Locator, ...values: string[]) {
  for (const v of values) await expect(row.getByRole('cell', { name: v, exact: true }).first()).toBeVisible();
}
const nav = (page: Page, name = 'القائمة الرئيسية') => page.getByRole('navigation', { name }).first();
const limited = (context: BrowserContext) =>
  context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);

/** The season as BASELINE, inactive: what a test that edits it starts from, whatever an earlier run left. */
async function baseline(page: Page) {
  expect((await call(page, 'PUT', SEASON, BASELINE)).status).toBe(200);
  expect((await post(page, `${SEASON}/deactivate`)).status).toBe(200);
}

test.afterEach(async ({ page, context }) => {
  // A full admin again (a test may have swapped in the -limited token), so the reset itself can't be refused.
  await context.clearCookies();
  await signInAs(context, ['admin']);
  expect(await flag(page, false)).toBe(true);
});

test('flag off: no nav item, the season and the board are not found, the BFF answers FEATURE_DISABLED', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  const calls: string[] = [];
  page.on('request', (r) => /adha/.test(r.url()) && calls.push(r.url()));
  await page.goto('/admin');
  await expect(nav(page).getByRole('link', { name: UI.nav })).toHaveCount(0);
  await expect(nav(page).getByText(UI.nav)).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(calls).toEqual([]); // L-7: nothing fetched behind a hidden item

  for (const path of ['/admin/adha', '/admin/adha/board']) {
    await page.goto(path);
    await expect(page.getByRole('status').filter({ hasText: UI.notFound })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: UI.title })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1, name: UI.boardTitle })).toHaveCount(0);
  }
  expect(await post(page, `${SEASON}/activate`)).toEqual({ status: 404, code: 'FEATURE_DISABLED' });
  expect(await call(page, 'GET', `${SEASON}/board`)).toEqual({ status: 404, code: 'FEATURE_DISABLED' });

  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin');
  await expect(nav(page).getByRole('link', { name: UI.nav })).toBeVisible();
});

test('the first visit shows an empty form; a minimal season saves and reads back the same after a reload', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  // §2.1: NOT_FOUND before the first PUT. A retry on the same server finds the season its first try saved.
  const fresh = (await call(page, 'GET', SEASON)).status === 404;
  await page.goto('/admin');
  await follow(page, nav(page).getByRole('link', { name: UI.nav }), /\/admin\/adha$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.title })).toBeVisible();
  await expect(page.getByLabel(UI.hijriYear)).toBeVisible();

  if (fresh) {
    // The empty form, not an error state.
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0); // Next's route announcer is an alert too
    await expect(page.getByLabel(UI.hijriYear)).toHaveValue('');
    await expect(page.getByLabel(UI.capacity, { exact: true })).toHaveCount(0);
    await expect(page.getByRole('switch', { name: UI.activeSwitch })).not.toHaveAttribute('aria-checked', 'true');
  }

  await page.getByLabel(UI.hijriYear).fill('1448');
  // The DS DatePicker: a button that opens a calendar and keeps the day in data-value.
  await pickDate(page.getByLabel(UI.bookingOpens), '2027-04-26');
  await pickDate(page.getByLabel(UI.earlyEnds), '2027-05-05');
  await pickDate(page.getByLabel(UI.lastBooking), '2027-05-15');
  await pickDate(page.getByLabel(UI.eidDate), '2027-05-16');
  if (fresh) {
    await page.getByRole('button', { name: UI.addDay }).click();
    await pick(page.getByLabel(UI.dayDate).first(), '2027-05-16');
    await page.getByRole('button', { name: UI.addSlot }).first().click();
    await page.getByLabel(UI.slotFrom, { exact: true }).first().fill('07:00');
    await page.getByLabel(UI.slotTo, { exact: true }).first().fill('11:00');
    // The cut comes from the picker (GET /adha-season/cutting-styles).
    await page.getByRole('checkbox', { name: QUARTERS.ar }).first().check();
    await page.getByRole('radio', { name: UI.methodBoth }).first().check();
  }
  await page.getByLabel(UI.capacity, { exact: true }).first().fill('30');
  await page.getByRole('button', { name: UI.save }).click();
  await expect(page.getByRole('status').getByText(UI.saved)).toBeVisible();

  // Action answer = GET: the same values after a reload.
  for (const pass of ['answer', 'reload']) {
    if (pass === 'reload') await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'إعدادات الأضحى 1448' })).toBeVisible();
    await expect(page.getByLabel(UI.hijriYear)).toHaveValue('1448');
    await expect(page.getByLabel(UI.bookingOpens)).toHaveAttribute('data-value', '2027-04-26');
    await expect(page.getByLabel(UI.lastBooking)).toHaveAttribute('data-value', '2027-05-15');
    await expect(page.getByLabel(UI.eidDate)).toHaveAttribute('data-value', '2027-05-16');
    expect(await page.getByLabel(UI.eidDate).innerText()).not.toMatch(ISO_DAY);
    await expect(page.getByLabel(UI.capacity, { exact: true })).toHaveCount(1);
    await expect(page.getByLabel(UI.capacity, { exact: true })).toHaveValue('30');
    await expect(page.getByRole('checkbox', { name: QUARTERS.ar }).first()).toBeChecked();
    await expect(page.getByRole('radio', { name: UI.methodBoth }).first()).toBeChecked();
  }
});

test('a capacity of 0 or empty is a field error with no PUT; a last booking day after the last season day is refused on its field', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await baseline(page);
  await page.goto('/admin/adha');
  const puts: string[] = [];
  page.on('request', (r) => r.method() === 'PUT' && /adha-season/.test(r.url()) && puts.push(r.url()));

  const capacity = page.getByLabel(UI.capacity, { exact: true }).first();
  await expect(capacity).toHaveValue('30');
  for (const bad of ['0', '']) {
    await capacity.fill(bad); // §2.2: an integer, 1 to 10000
    await page.getByRole('button', { name: UI.save }).click();
    await expect(capacity).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText(UI.capacityError).first()).toBeVisible();
  }
  expect(puts).toEqual([]);

  // §2.2 afterLastDay: lastBookingDate after the last day in `days` (2027-05-16). The client may catch it, or show
  // the server's VALIDATION_FAILED on the field.
  await capacity.fill('30');
  const last = page.getByLabel(UI.lastBooking);
  await pickDate(last, '2027-05-20');
  await page.getByRole('button', { name: UI.save }).click();
  // The DatePicker carries no aria-invalid: the error is the field's own alert, its description.
  await expect(page.getByRole('main').getByRole('alert').filter({ hasText: UI.afterLastDayError })).toBeVisible();
  await expect(last).toHaveAccessibleDescription(UI.afterLastDayError);
  await expect(page.getByRole('status').getByText(UI.saved)).toHaveCount(0);

  await page.reload();
  await expect(page.getByLabel(UI.capacity, { exact: true }).first()).toHaveValue('30');
  await expect(page.getByLabel(UI.lastBooking)).toHaveAttribute('data-value', '2027-05-15');
});

test('the switch activates after a confirm (cancel leaves it inactive), survives a reload, and deactivates back', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await baseline(page);
  await page.goto('/admin/adha');
  const active = page.getByRole('switch', { name: UI.activeSwitch });
  await expect(active).toHaveAttribute('aria-checked', 'false');

  await active.click();
  await page.getByRole('dialog').getByRole('button', { name: UI.cancel }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(active).toHaveAttribute('aria-checked', 'false');

  await active.click();
  await page.getByRole('dialog').getByRole('button', { name: UI.activateConfirm, exact: true }).click();
  await expect(active).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(page.getByRole('switch', { name: UI.activeSwitch })).toHaveAttribute('aria-checked', 'true');

  await page.getByRole('switch', { name: UI.activeSwitch }).click();
  await page.getByRole('dialog').getByRole('button', { name: UI.deactivateConfirm, exact: true }).click();
  await expect(page.getByRole('switch', { name: UI.activeSwitch })).toHaveAttribute('aria-checked', 'false');
  await page.reload();
  await expect(page.getByRole('switch', { name: UI.activeSwitch })).toHaveAttribute('aria-checked', 'false');
});

test('activating a season with no days is refused with ADHA_SEASON_NO_DAYS and its message', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await baseline(page);
  try {
    // §2.2: 0 days is allowed while inactive; §2.3: activate then answers 409 ADHA_SEASON_NO_DAYS.
    expect((await call(page, 'PUT', SEASON, { ...BASELINE, days: [] })).status).toBe(200);
    expect(await post(page, `${SEASON}/activate`)).toEqual({ status: 409, code: 'ADHA_SEASON_NO_DAYS' });

    await page.goto('/admin/adha');
    const active = page.getByRole('switch', { name: UI.activeSwitch });
    await active.click();
    await page.getByRole('dialog').getByRole('button', { name: UI.activateConfirm, exact: true }).click();
    await expect(page.getByRole('main').getByRole('alert').filter({ hasText: UI.noDaysError })).toBeVisible();
    await expect(active).toHaveAttribute('aria-checked', 'false');
  } finally {
    await baseline(page); // the board and form tests expect the season's day back
  }
});

test('the board shows each day booked / capacity with the API percent and status; a day shows its slots and vendors; the day exports as CSV', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await baseline(page);
  await page.goto('/admin/adha');
  await follow(page, page.getByRole('main').getByRole('link', { name: UI.boardTab }), /\/admin\/adha\/board/);
  await expect(page.getByRole('heading', { level: 1, name: UI.boardTitle })).toBeVisible();
  const main = page.getByRole('main');

  // §5.1's day: 88 / 100, 88%, almost_full; 2027-05-16 is a Sunday, never shown as ISO.
  const eid = main.getByRole('button', { name: /يوم العيد/ }).or(main.getByRole('tab', { name: /يوم العيد/ })).first();
  await expect(eid).toContainText('88 / 100');
  await expect(eid).toContainText('88%');
  await expect(eid).toContainText(AR.almost_full);
  await expect(eid).toContainText('الأحد');
  expect(await main.innerText()).not.toMatch(ISO_DAY);

  await eid.click(); // choosing a day on the same page (a button or tab, not a navigation)
  const slots = page.getByRole('table', { name: UI.slotsTable });
  await expect(slots.getByRole('columnheader', { name: 'نعيمي' })).toBeVisible();
  await expect(slots.getByRole('columnheader', { name: 'حاشي' })).toBeVisible();
  const full = slots.getByRole('row').filter({ hasText: AR.full });
  await expect(full).toHaveCount(1);
  await cells(full, '60', '100%', '52', '8'); // 07:00–11:00: 60 / 60, نعيمي 52, حاشي 8
  const open = slots.getByRole('row').filter({ hasText: AR.available });
  await expect(open).toHaveCount(1);
  await cells(open, '28', '40', '70%'); // 13:00–17:00: 28 / 40, نعيمي 28
  await expect(open.getByRole('cell', { name: '8', exact: true })).toHaveCount(0); // no حاشي here

  const vendors = page.getByRole('table', { name: UI.vendorsTable });
  const rayan = vendors.getByRole('row').filter({ hasText: 'ملحمة الريان' });
  await cells(rayan, '38', '50', '76%');
  await expect(rayan).toContainText(AR.available);
  const jazlah = vendors.getByRole('row').filter({ hasText: 'جزلة' });
  await cells(jazlah, '50', '100%');
  await expect(jazlah).toContainText(AR.full);

  // §5.2: the file is named by the API's fileName, «jazlah-adha-{date}.csv» without a vendor filter.
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: UI.export }).click();
  expect((await download).suggestedFilename()).toBe('jazlah-adha-2027-05-16.csv');
});

test('an admin without the settings area gets the denied state on the season, and without orders on the board', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await limited(context);
  await page.goto('/admin/adha');
  await expect(page.getByText(UI.denied)).toBeVisible();
  await expect(page.getByLabel(UI.hijriYear)).toHaveCount(0);
  await expect(page.getByRole('button', { name: UI.save })).toHaveCount(0);

  await page.goto('/admin/adha/board');
  await expect(page.getByText(UI.denied)).toBeVisible();
  await expect(page.getByRole('button', { name: UI.export })).toHaveCount(0);
  await expect(page.getByText(AR.almost_full)).toHaveCount(0);
});

test('English shows the board with the contract status labels', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await baseline(page);
  await page.goto('/en/admin/adha/board');
  await expect(nav(page, 'Main menu').getByRole('link', { name: UI.navEn })).toBeVisible();
  const main = page.getByRole('main');
  const eid = main.getByRole('button', { name: /Eid day/ }).or(main.getByRole('tab', { name: /Eid day/ })).first();
  await expect(eid).toContainText(EN.almost_full);
  await expect(eid).toContainText('Sun');
  await eid.click();
  await expect(page.getByRole('table').first()).toContainText(EN.full);
  await expect(main.getByText(EN.available, { exact: true }).first()).toBeVisible();
  for (const l of Object.values(AR)) await expect(main.getByText(l)).toHaveCount(0);
  expect(await main.innerText()).not.toMatch(ISO_DAY);
});
