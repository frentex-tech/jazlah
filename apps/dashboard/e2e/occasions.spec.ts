import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';

// #123 OCC-DSH-1, written from docs/contracts/v11-part3/occasions.md (not from the code). The mock seeds the contract's
// examples: OC-1043 (needs_quote, خالد, زواج, 8 × حري كبير, event day 2027-01-20, a Wednesday), OC-1044 (Ex B, quoted),
// OC-1045 (expired), OC-1046 (accepted). One mock store for the run: each mutating test owns its own request and acts
// only while the action is still offered, so a retry finds the state its first try left and checks it the same way.
// The flag is turned on per test and off again after each.

// UI text the contract doesn't fix. Align these with the screens if they differ.
const UI = {
  nav: 'المناسبات',
  navEn: 'Occasions',
  title: 'طلبات المناسبات',
  titleEn: 'Occasion requests',
  settingsTab: 'المناسبات',
  quoteButton: 'إرسال العرض للعميل',
  rejectButton: 'رفض الطلب',
  rejectReason: 'سبب الرفض',
  rejectConfirm: 'رفض الطلب',
  carcassUnit: /سعر الذبيحة/,
  services: /الخدمات/,
  delivery: /التوصيل/,
  quoteNote: /ملاحظة/,
  depositPct: /نسبة العربون/,
  quoteValidity: /صلاحية العرض/,
  carcassesPerDay: /الذبائح في اليوم/,
  save: 'حفظ',
  saved: 'حُفظت إعدادات المناسبات',
  notFound: 'الصفحة غير موجودة', // existing convention (charity, loyalty)
  denied: 'ليست لديك صلاحية', // existing convention (orders)
} as const;

// §3, exactly.
const AR = { needs_quote: 'بانتظار التسعير', quoted: 'أُرسل العرض', accepted: 'قُبل العرض', deposit_paid: 'دُفع العربون', scheduled: 'مؤكد', fulfilled: 'تم التسليم', cancelled: 'ملغي', expired: 'انتهى العرض' };
const EN = { needs_quote: 'Awaiting quote', quoted: 'Quote sent', accepted: 'Quote accepted', deposit_paid: 'Deposit paid', scheduled: 'Confirmed', fulfilled: 'Delivered', cancelled: 'Cancelled', expired: 'Quote expired' };
const ISO_DAY = /\d{4}-\d{2}-\d{2}/;
// The contract's ids (§5.2) and the mock's other seeds.
const ID = { oc1043: '4e2a9c71-8b3d-4f60-a1e5-7c9d0b2f3a48', oc1044: '5f3b0d82-9c4e-4a71-b2f6-8d0e1c3a4b59' };
const EX_B_QUOTE = { carcassUnitHalalas: 118_000, servicesHalalas: 49_567, deliveryHalalas: 5_000, note: 'شامل الذبح والتقطيع' };

async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ occasions: v }) })).ok, on);
}
/** A JSON POST to our BFF from the page (same origin): the status and the error code. */
const post = (page: Page, url: string, body: unknown) =>
  page.evaluate(async ({ url, body }) => {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: res.status, code: ((await res.json().catch(() => null)) as { code?: string } | null)?.code };
  }, { url, body });
const nav = (page: Page, name = 'القائمة الرئيسية') => page.getByRole('navigation', { name }).first();
const table = (page: Page) => page.getByRole('table').first();
const dataRows = (page: Page) => table(page).getByRole('row').filter({ has: page.getByRole('link') });
const row = (page: Page, number: string) => table(page).getByRole('row').filter({ hasText: number });
const limited = (context: BrowserContext) =>
  context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);

/** The queue, then the request's row link (never a bare row click). */
async function open(page: Page, number: string) {
  await page.goto('/admin/occasions');
  await follow(page, row(page, number).getByRole('link', { name: new RegExp(number) }), /\/admin\/occasions\/.+/);
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(number) })).toBeVisible();
}

test.afterEach(async ({ page, context }) => {
  // A full admin again (a test may have swapped in the -limited token), so the reset itself can't be refused.
  await context.clearCookies();
  await signInAs(context, ['admin']);
  expect(await flag(page, false)).toBe(true);
});

test('flag off: no nav item, no counts fetched, the queue and the detail are not found, actions answer FEATURE_DISABLED', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  const calls: string[] = [];
  page.on('request', (r) => /\/occasions/.test(r.url()) && calls.push(r.url()));
  await page.goto('/admin');
  await expect(nav(page).getByRole('link', { name: UI.nav })).toHaveCount(0);
  await expect(nav(page).getByText(UI.nav)).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(calls).toEqual([]); // L-7: no counts or badges behind a hidden item
  await page.goto('/admin/occasions');
  await expect(page.getByRole('status').filter({ hasText: UI.notFound })).toBeVisible();
  await expect(page.getByText(AR.needs_quote)).toHaveCount(0);
  await expect(page.getByText('OC-1043')).toHaveCount(0);

  await page.goto(`/admin/occasions/${ID.oc1043}`);
  await expect(page.getByRole('status').filter({ hasText: UI.notFound })).toBeVisible();
  await expect(page.getByText('OC-1043')).toHaveCount(0);
  expect(await post(page, `/api/admin/occasions/${ID.oc1043}/quote`, EX_B_QUOTE)).toEqual({ status: 404, code: 'FEATURE_DISABLED' });

  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin');
  await expect(nav(page).getByRole('link', { name: UI.nav })).toBeVisible();
});

test('the queue puts needs_quote first, uses the contract labels and dates, and searches by number', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin');
  await follow(page, nav(page).getByRole('link', { name: UI.nav }), /\/admin\/occasions$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.title })).toBeVisible();

  const oc = row(page, 'OC-1043');
  await expect(oc).toContainText(AR.needs_quote);
  await expect(oc).toContainText('خالد');
  await expect(oc).toContainText('زواج');
  // The event day 2027-01-20 is formatted with its weekday, never ISO.
  await expect(oc).toContainText('الأربعاء');
  expect(await oc.innerText()).not.toMatch(ISO_DAY);

  // needs_quote rows come before every other status.
  const texts = await dataRows(page).allInnerTexts();
  expect(texts.length).toBeGreaterThan(0);
  const firstOther = texts.findIndex((t) => !t.includes(AR.needs_quote));
  const lastNeeds = texts.map((t) => t.includes(AR.needs_quote)).lastIndexOf(true);
  expect(lastNeeds).toBeGreaterThanOrEqual(0);
  if (firstOther !== -1) expect(lastNeeds).toBeLessThan(firstOther);
  // Every status shown is one of §3's labels.
  const labels = Object.values(AR);
  for (const t of texts) expect(labels.some((l) => t.includes(l))).toBe(true);

  await page.getByRole('main').getByRole('searchbox').fill('OC-1043'); // the page's own box, not the top bar search
  await expect(dataRows(page)).toHaveCount(1);
  await expect(row(page, 'OC-1043')).toBeVisible();

  await follow(page, row(page, 'OC-1043').getByRole('link', { name: /OC-1043/ }), /\/admin\/occasions\/.+/);
  await expect(page.getByRole('heading', { level: 1, name: /OC-1043/ })).toBeVisible();
  await expect(page.getByText(AR.needs_quote).first()).toBeVisible();
});

test('an empty or invalid quote amount shows a field error and sends nothing', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await open(page, 'OC-1043');
  const posts: string[] = [];
  page.on('request', (r) => r.method() === 'POST' && /occasions\/.+\/quote/.test(r.url()) && posts.push(r.url()));
  const send = page.getByRole('button', { name: UI.quoteButton });
  test.skip((await send.count()) === 0, 'OC-1043 was quoted by a later test of an earlier run on this server');

  const unit = page.getByLabel(UI.carcassUnit);
  await unit.fill('');
  await send.click();
  await expect(unit).toHaveAttribute('aria-invalid', 'true');

  await unit.fill('0'); // carcassUnitHalalas ≥ 1
  await send.click();
  await expect(unit).toHaveAttribute('aria-invalid', 'true');

  await unit.fill('abc');
  await page.getByLabel(UI.services).fill('-5');
  await send.click();
  await expect(unit).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel(UI.services)).toHaveAttribute('aria-invalid', 'true');

  expect(posts).toEqual([]);
  await page.reload();
  await expect(page.getByText(AR.needs_quote).first()).toBeVisible();
});

test('a linked animal: its card, the auto-line hint, and the quote adds its line last at the agreed price (#1081)', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await open(page, 'OC-1049');
  const card = page.getByRole('region', { name: 'الحيوان المرتبط' });
  await expect(card).toContainText('AN-000001');
  await expect(card).toContainText('SA-1024');
  await expect(card).toContainText('كبير');
  await expect(card).toContainText('1,850.00');
  await expect(card).toContainText('1,500.00');
  await expect(card).toContainText('1,550.00');
  const send = page.getByRole('button', { name: UI.quoteButton });
  test.skip((await send.count()) === 0, 'OC-1049 was quoted by an earlier run on this server');
  await expect(page.getByText('سطر الحيوان المرتبط ينضاف تلقائي بسعره المتفق عليه، وسعر الذبيحة لطلبات العميل بس.')).toBeVisible();
  // The summary follows the form (P5U3-1): 8 × 100 SAR for the customer's carcasses + the animal at 1,850 = 2,650.00.
  const summary = page.getByRole('region', { name: 'ملخص العرض' });
  // P5U4-3: the count beside the carcass price is the customer's carcasses (8), never the animal line (#1108).
  await expect(page.getByRole('region', { name: 'التسعير' }).getByText('عدد الذبائح', { exact: true }).locator('..')).toHaveText(/عدد الذبائح\s*8$/);
  await page.getByLabel(UI.carcassUnit).fill('100');
  await page.getByLabel(UI.services).fill('0');
  await page.getByLabel(UI.delivery).fill('0');
  await expect(summary).toContainText('2,650.00');
  await expect(summary).toContainText('1 × ');
  await expect(summary).toContainText('−1,550.00');
  await expect(summary.getByText('الإجمالي هذا مجموع الأسعار اللي كتبتها، والعربون ينحسب بعد الإرسال.')).toBeVisible();
  // A new carcass price moves the total; the animal's line does not change: 8 × 1,000 + 1,850 = 9,850.00.
  await page.getByLabel(UI.carcassUnit).fill('1000');
  await expect(summary).toContainText('9,850.00');
  await expect(summary).not.toContainText('2,650.00');
  await send.click();
  await expect(page.getByText(AR.quoted).first()).toBeVisible();
  const lines = page.getByRole('region', { name: 'البنود' }).getByRole('listitem');
  await expect(lines.last()).toContainText('الحيوان المرتبط');
  await expect(lines.last()).toContainText('1,850.00');
  await expect(lines.first()).not.toContainText('الحيوان المرتبط');
  // After the quote: the deposit 30% (2,955.00) less the animal's 1,550.00 = the API's deposit due 1,405.00, as «حالة الدفع».
  await expect(summary).toContainText('9,850.00');
  await expect(summary).toContainText('2,955.00');
  await expect(summary.getByText('المدفوع مقدمًا بالحيوان المرتبط')).toBeVisible();
  await expect(summary).toContainText('−1,550.00');
  await expect(summary.getByText('العربون المستحق')).toBeVisible();
  await expect(summary).toContainText('1,405.00');
  await expect(summary).toContainText('6,895.00');
  await expect(page.getByRole('region', { name: 'حالة الدفع' })).toContainText('1,405.00');
});

/** After a quote of Ex B's amounts: the server totals, VAT included and not added, and reject the only action. */
async function expectExBQuoted(page: Page) {
  await expect(page.getByText(AR.quoted).first()).toBeVisible();
  const main = page.getByRole('main');
  await expect(main).toContainText('9,985.67');
  await expect(main).toContainText('شامل ضريبة القيمة المضافة 15%');
  await expect(main).toContainText('1,302.48');
  await expect(main).not.toContainText('11,288.15'); // VAT added on top would be 998,567 + 130,248
  await expect(main).toContainText('شامل الذبح والتقطيع');
  // allowedActions from quoted is ["reject"]: no quote button any more.
  await expect(page.getByRole('button', { name: UI.quoteButton })).toHaveCount(0);
  await expect(page.getByRole('button', { name: UI.rejectButton })).toBeVisible();
}

test('an admin quote sends the offer and shows the server totals, VAT included, the same after a reload', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await open(page, 'OC-1043');

  const send = page.getByRole('button', { name: UI.quoteButton });
  if (await send.count()) {
    // Ex B: 118,000 × 8 + 49,567 + 5,000 = 998,567 halalas; VAT inside it 130,248.
    await page.getByLabel(UI.carcassUnit).fill('1180');
    await page.getByLabel(UI.services).fill('495.67');
    await page.getByLabel(UI.delivery).fill('50');
    await page.getByLabel(UI.quoteNote).fill('شامل الذبح والتقطيع');
    await send.click();
  }
  await expectExBQuoted(page);
  await page.reload();
  await expectExBQuoted(page);
});

test('an expired quote can be quoted again', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await open(page, 'OC-1045');

  const send = page.getByRole('button', { name: UI.quoteButton });
  if (await send.count()) {
    await expect(page.getByText(AR.expired).first()).toBeVisible();
    // The form starts from the last quote (Ex B's amounts): sent as it is.
    await expect(page.getByLabel(UI.carcassUnit)).toHaveValue('1180.00');
    await send.click();
  }
  await expectExBQuoted(page);
  await page.reload();
  await expectExBQuoted(page);
});

test('quoting a request that is already quoted answers 409 QUOTE_NOT_ALLOWED', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/occasions');
  expect(await post(page, `/api/admin/occasions/${ID.oc1044}/quote`, EX_B_QUOTE)).toEqual({ status: 409, code: 'QUOTE_NOT_ALLOWED' });
});

test('a rejection with a reason cancels the request and leaves no actions', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await open(page, 'OC-1046');

  const reject = page.getByRole('button', { name: UI.rejectButton });
  if (await reject.count()) {
    await expect(page.getByText(AR.accepted).first()).toBeVisible();
    await reject.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(UI.rejectReason).fill('لا يتوفر العدد في هذا التاريخ');
    await dialog.getByRole('button', { name: UI.rejectConfirm }).click();
  }

  for (const pass of ['answer', 'reload']) {
    if (pass === 'reload') await page.reload();
    await expect(page.getByText(AR.cancelled).first()).toBeVisible();
    await expect(page.getByRole('main')).toContainText('لا يتوفر العدد في هذا التاريخ');
    // allowedActions is empty once cancelled.
    await expect(page.getByRole('button', { name: UI.quoteButton })).toHaveCount(0);
    await expect(page.getByRole('button', { name: UI.rejectButton })).toHaveCount(0);
  }
  await page.goto('/admin/occasions');
  await expect(row(page, 'OC-1046')).toContainText(AR.cancelled);
});

test('an admin without the orders area gets the denied state on the queue', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await limited(context);
  await page.goto('/admin/occasions');
  await expect(page.getByText(UI.denied)).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await expect(page.getByText('OC-1043')).toHaveCount(0);
});

test('an admin without the settings area gets the denied state on the occasions settings', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await limited(context);
  await page.goto('/admin/settings/occasions');
  await expect(page.getByText(UI.denied)).toBeVisible();
  await expect(page.getByLabel(UI.depositPct)).toHaveCount(0);
});

test('the occasions settings tab works with the flag off (§2)', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/settings/operations');
  await follow(page, page.getByRole('navigation', { name: 'صفحات الإعدادات' }).getByRole('link', { name: UI.settingsTab }), /\/admin\/settings\/occasions$/);
  await expect(page.getByLabel(UI.depositPct)).toHaveValue('30');
  await page.getByRole('button', { name: UI.save, exact: true }).click();
  await expect(page.getByText(UI.saved)).toBeVisible();
});

test('the occasions settings tab loads, refuses an out-of-range value and keeps a saved one', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/settings/operations');
  await follow(page, page.getByRole('navigation', { name: 'صفحات الإعدادات' }).getByRole('link', { name: UI.settingsTab }), /\/admin\/settings\/occasions$/);

  // §9 defaults.
  const deposit = page.getByLabel(UI.depositPct);
  await expect(deposit).toHaveValue('30');
  await expect(page.getByLabel(UI.quoteValidity)).toHaveValue('48');
  await expect(page.getByLabel(UI.carcassesPerDay)).toHaveValue('20');

  await deposit.fill('101'); // 1–100
  await page.getByRole('button', { name: UI.save, exact: true }).click();
  await expect(deposit).toHaveAttribute('aria-invalid', 'true');
  await page.reload();
  await expect(page.getByLabel(UI.depositPct)).toHaveValue('30');

  await page.getByLabel(UI.depositPct).fill('25');
  await page.getByRole('button', { name: UI.save, exact: true }).click();
  await expect(page.getByText(UI.saved)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(UI.depositPct)).toHaveValue('25');

  // Back to the default for the rest of the run.
  await page.getByLabel(UI.depositPct).fill('30');
  await page.getByRole('button', { name: UI.save, exact: true }).click();
  await expect(page.getByText(UI.saved)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(UI.depositPct)).toHaveValue('30');
});

test('English shows the queue with the contract labels', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/en/admin/occasions');
  await expect(page.getByRole('heading', { level: 1, name: UI.titleEn })).toBeVisible();
  await expect(nav(page, 'Main menu').getByRole('link', { name: UI.navEn })).toBeVisible();
  await expect(row(page, 'OC-1043')).toBeVisible(); // the rows have loaded: allInnerTexts doesn't wait
  const texts = await dataRows(page).allInnerTexts();
  expect(texts.length).toBeGreaterThan(0);
  const labels = Object.values(EN);
  for (const t of texts) expect(labels.some((l) => t.includes(l))).toBe(true);
  for (const l of Object.values(AR)) await expect(table(page).getByText(l)).toHaveCount(0);
  // OC-1043's event day, with its weekday, never ISO.
  const oc = row(page, 'OC-1043');
  await expect(oc).toContainText('Wed');
  expect(await oc.innerText()).not.toMatch(ISO_DAY);
});
