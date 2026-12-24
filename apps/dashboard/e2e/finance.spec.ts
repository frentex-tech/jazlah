import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';

// Mock (src/features/finance/backend.mock.ts): ledgers of مجازر الفلاح (the vendor session), ذبائح الرياض and the
// suspended أسواق الراعي, dated back from today; each has paid payouts and one for the next Thursday. An access token
// ending in «-limited» is refused. One mock store for the run: the flag is turned on here and off after each test, and
// only ذبائح الرياض's payout is marked paid (the store's pages read مجازر الفلاح).

async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  await page.evaluate(async (v) => fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ finance: v }) }), on);
  await page.reload();
}
const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();
const limited = (context: BrowserContext, panel: 'admin' | 'vendor') =>
  context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: `jz_at_${panel}`, value: `mock-at-${panel}-limited` }]);

test.beforeEach(async ({ page, context }) => {
  await signInAs(context, ['admin', 'vendor']);
  await flag(page, true);
});
test.afterEach(async ({ page, context }) => {
  await signInAs(context, ['admin', 'vendor']);
  await flag(page, false);
});

test('balances: the month against the last, every store, and a store ledger', async ({ page }) => {
  await follow(page, nav(page).getByRole('link', { name: 'المالية' }), /\/admin\/finance$/);
  await expect(page.getByRole('heading', { level: 1, name: 'الأرصدة' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'الأرصدة' })).toHaveAttribute('aria-current', 'page');
  for (const kpi of ['عمولة المنصة', 'مستحقات البائعين', 'مبالغ معلّقة']) await expect(page.getByRole('region', { name: kpi })).toContainText('ر.س');
  await expect(page.getByRole('region', { name: /^إجمالي المبيعات \(/ })).toBeVisible();

  const table = page.getByRole('table', { name: 'الأرصدة' });
  await expect(table.getByRole('row').filter({ hasText: 'ذبائح الرياض' })).toContainText('جاهز للدفع');
  await expect(table.getByRole('row').filter({ hasText: 'أسواق الراعي' })).toContainText('معلّق');
  await page.getByRole('group', { name: 'حالة الرصيد' }).getByRole('button', { name: 'معلّق' }).click();
  await expect(table.getByRole('row')).toHaveCount(2); // header + أسواق الراعي
  await page.getByRole('group', { name: 'حالة الرصيد' }).getByRole('button', { name: 'الكل' }).click();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'تصدير الأرصدة' }).click();
  expect((await download).suggestedFilename()).toMatch(/^jazla-balances-\d{4}-\d{2}-\d{2}\.csv$/);

  await follow(page, table.getByRole('row').filter({ hasText: 'مجازر الفلاح' }).getByRole('link'), /\/admin\/finance\/vendors\//);
  await expect(page.getByRole('heading', { level: 1, name: 'رصيد مجازر الفلاح' })).toBeVisible();
  const ledger = page.getByRole('table', { name: 'حركات الرصيد' });
  await expect(ledger.getByRole('row').filter({ hasText: '#C-2031' })).toContainText('استرداد شكوى');
  await expect(ledger.getByRole('row').filter({ hasText: '#P-0317' })).toContainText('تحويل');
});

test('payouts: a scheduled payout is recorded as transferred with its bank reference', async ({ page }) => {
  await page.goto('/admin/finance/payouts');
  await expect(page.getByRole('heading', { level: 1, name: 'الدفعات' })).toBeVisible();
  const row = page.getByRole('table', { name: 'الدفعات' }).getByRole('row').filter({ hasText: '#P-0411' });
  await expect(row).toContainText('بانتظار الاعتماد');
  await expect(page.getByRole('row').filter({ hasText: '#P-0204' })).toContainText('معلّقة');
  await expect(page.getByRole('row').filter({ hasText: '#P-0204' }).getByRole('button')).toHaveCount(0);

  await row.getByRole('button', { name: 'تسجيل تحويل الدفعة P-0411' }).click();
  const dialog = page.getByRole('dialog', { name: 'تسجيل تحويل الدفعة P-0411' });
  await dialog.getByLabel('مرجع التحويل').fill('ab');
  await dialog.getByRole('button', { name: 'تسجيل التحويل' }).click();
  await expect(dialog.getByText('اكتب مرجع التحويل من 3 إلى 100 حرف.')).toBeVisible();
  await dialog.getByLabel('مرجع التحويل').fill('TRF-778812');
  // #908: a slow answer and the confirm pressed twice from the keyboard record one transfer (loading is disabled).
  let posts = 0;
  await page.route('**/api/admin/finance/payouts/*/mark-paid', async (route) => {
    posts++;
    await new Promise((r) => setTimeout(r, 800));
    await route.continue();
  });
  const confirm = dialog.getByRole('button', { name: 'تسجيل التحويل' });
  await confirm.focus();
  await page.keyboard.press('Enter');
  await expect(confirm).toBeDisabled();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').getByText('سُجّل تحويل الدفعة P-0411.').last()).toBeVisible();
  expect(posts).toBe(1);
  await page.unroute('**/api/admin/finance/payouts/*/mark-paid');
  await expect(row).toContainText('تم التحويل');
  await expect(row.getByRole('button')).toHaveCount(0);

  await page.getByRole('group', { name: 'حالة الدفعة' }).getByRole('button', { name: 'تم التحويل' }).click();
  await expect(page.getByRole('row').filter({ hasText: '#P-0411' })).toBeVisible();
});

test('reports: the last 7 days, and each report of a period as CSV', async ({ page }) => {
  await page.goto('/admin/finance/reports');
  await expect(page.getByRole('heading', { level: 1, name: 'التقارير المالية' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'المبيعات الأسبوعية (ألف ر.س)' }).getByRole('listitem')).toHaveCount(7);
  const exp = page.getByRole('region', { name: 'تصدير تقرير' });
  for (const [name, file] of [['تقرير المبيعات', 'sales'], ['تقرير العمولات', 'commission'], ['تقرير ضريبة القيمة المضافة', 'vat'], ['تقرير الدفع عند الاستلام', 'cod']] as const) {
    const download = page.waitForEvent('download');
    await exp.getByRole('button', { name }).click();
    expect((await download).suggestedFilename()).toMatch(new RegExp(`^jazla-${file}-\\d{4}-\\d{2}-\\d{2}-\\d{4}-\\d{2}-\\d{2}\\.csv$`));
  }
});

test('an admin without the finance permission sees the finance-only state', async ({ page, context }) => {
  await limited(context, 'admin');
  await page.goto('/admin/finance');
  await expect(page.getByText('الصفحات المالية متاحة لدور المالية والإدارة العليا فقط.')).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'تصدير الأرصدة' })).toHaveCount(0);
  await page.goto('/admin/finance/payouts');
  await expect(page.getByText('الصفحات المالية متاحة لدور المالية والإدارة العليا فقط.')).toBeVisible();
});

test('the flag hides finance from both panels', async ({ page }) => {
  await flag(page, false);
  await expect(nav(page).getByRole('link', { name: 'المالية' })).toHaveCount(0);
  await page.goto('/admin/finance/reports');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
  await page.goto('/vendor');
  await expect(nav(page).getByRole('link', { name: 'الأرباح' })).toHaveCount(0);
  await page.goto('/vendor/earnings');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
});

test('vendor earnings: the period, the next payout and the entries, then the payouts', async ({ page }) => {
  await page.goto('/vendor');
  await follow(page, nav(page).getByRole('link', { name: 'الأرباح' }), /\/vendor\/earnings$/);
  await expect(page.getByRole('heading', { level: 1, name: 'الأرباح' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'الرصيد القابل للسحب' })).toContainText('ر.س');
  await expect(page.getByRole('region', { name: /^عمولة جزلة \(\d+%\)$/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'الدفعة القادمة' })).toContainText('إلى الحساب المنتهي بـ');

  await page.getByRole('group', { name: 'الفترة' }).getByRole('button', { name: 'آخر 7 أيام' }).click();
  await expect(page.getByRole('region', { name: 'مبيعات آخر 7 أيام' })).toBeVisible();
  const entries = page.getByRole('table', { name: 'حركات الرصيد' });
  await expect(entries.getByRole('row').filter({ hasText: '#10478' })).toContainText('قيد التسوية');
  await expect(entries.getByRole('row').filter({ hasText: '#10398' })).toHaveCount(0); // 16 days ago
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'تصدير CSV' }).click();
  expect((await download).suggestedFilename()).toMatch(/^jazla-earnings-.*\.csv$/);

  await follow(page, page.getByRole('link', { name: 'عرض الدفعات' }), /\/vendor\/earnings\/payouts$/);
  await expect(page.getByRole('heading', { level: 1, name: 'الدفعات' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'حساب الدفعات' })).toContainText('مجازر الفلاح');
  await page.getByRole('group', { name: 'الفترة' }).getByRole('button', { name: 'آخر 7 أيام' }).click();
  const payouts = page.getByRole('table', { name: 'الدفعات' });
  await expect(payouts.getByRole('row').filter({ hasText: '#P-0318' })).toContainText('مجدولة');
  await expect(payouts.getByRole('row').filter({ hasText: '#P-0316' })).toHaveCount(0); // 12 days ago
});

test('a store member without the finance permission sees the owner-only state', async ({ page, context }) => {
  await limited(context, 'vendor');
  await page.goto('/vendor/earnings');
  await expect(page.getByText('الأرباح متاحة لمالك المتجر فقط')).toBeVisible();
  await expect(page.getByText('اطلب من مالك المتجر منحك صلاحية المالية.')).toBeVisible();
  await page.goto('/vendor/earnings/payouts');
  await expect(page.getByText('الدفعات متاحة لمالك المتجر فقط')).toBeVisible();
});

test("the store's numbers match the admin's view of the same store", async ({ page }) => {
  await page.goto('/vendor/earnings');
  const balance = page.getByRole('region', { name: 'الرصيد القابل للسحب' }).locator('p').first();
  await expect(balance).toContainText('ر.س');
  const storeBalance = await balance.innerText();
  await page.getByRole('group', { name: 'الفترة' }).getByRole('button', { name: 'آخر 7 أيام' }).click();
  await expect(page.getByRole('table', { name: 'حركات الرصيد' }).getByRole('row').filter({ hasText: '#10478' })).toBeVisible(); // the 7 days' page
  const storeRows = await page.getByRole('table', { name: 'حركات الرصيد' }).getByRole('row').filter({ hasText: '#104' }).allInnerTexts();

  await page.goto('/admin/finance');
  const row = page.getByRole('table', { name: 'الأرصدة' }).getByRole('row').filter({ hasText: 'مجازر الفلاح' });
  await expect(row).toContainText(storeBalance);
  await follow(page, row.getByRole('link'), /\/admin\/finance\/vendors\//);
  await expect(page.getByRole('region', { name: 'الرصيد المستحق' })).toContainText(storeBalance);
  const ledger = page.getByRole('table', { name: 'حركات الرصيد' });
  expect(storeRows.length).toBeGreaterThan(0);
  for (const r of storeRows) {
    const cells = r.split(/[\t\n]+/).map((c) => c.trim()).filter(Boolean); // order, date, kind, sales, commission, net
    await expect(ledger.getByRole('row').filter({ hasText: cells[0] })).toContainText(cells.at(-1)!);
  }
});
