import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick } from './pickers';

// Mocks (src/features/loyalty/backend.mock.ts, src/features/charity/backend.mock.ts). One mock store for the run: the
// flags are turned on here and off again at the end.

async function flags(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ loyalty: v, charity: v }) })).ok, on);
}
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();

test.afterEach(async ({ page }) => {
  await flags(page, false);
});

test('loyalty and the Sahm Al-Khair settings tab are hidden while their flags are off', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/settings/operations');
  await expect(nav(page).getByRole('link', { name: 'الولاء والنقاط' })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'صفحات الإعدادات' }).getByRole('link', { name: 'سهم الخير' })).toHaveCount(0);
  await page.goto('/admin/loyalty');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
  await page.goto('/admin/settings/charity');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
});

test('the points summary, and the earning rules are checked and saved', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flags(page, true)).toBe(true);
  await page.goto('/admin');
  await follow(page, nav(page).getByRole('link', { name: 'الولاء والنقاط' }), /\/admin\/loyalty$/);
  await expect(page.getByRole('heading', { level: 1, name: 'النقاط والمكافآت' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'نقاط قائمة' })).toContainText('184,300');
  await expect(page.getByRole('region', { name: 'قيمة الالتزام' })).toContainText('18,430.00 ر.س');
  await expect(page.getByLabel('قيمة النقطة عند الاستبدال')).toHaveValue('0.10');
  await expect(page.getByText('100 نقطة = 10.00 ر.س')).toBeVisible();
  await expect(page.getByLabel('نقاط سهم الخير')).toHaveValue('20'); // charity is on in this test

  await page.getByLabel('مدة صلاحية النقاط (يوم)').fill('10');
  await page.getByLabel('حد الاستبدال في الطلب (%)').fill('');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByText('من 30 إلى 3,650')).toBeVisible();
  await expect(page.getByText('أدخل رقمًا صحيحًا')).toBeVisible();

  await page.getByLabel('مدة صلاحية النقاط (يوم)').fill('180');
  await page.getByLabel('حد الاستبدال في الطلب (%)').fill('25');
  await page.getByLabel('قيمة النقطة عند الاستبدال').fill('0.20');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await toast(page, 'حُفظت قواعد الكسب');
  await expect(page.getByRole('region', { name: 'قيمة الالتزام' })).toContainText('36,860.00 ر.س');
  await page.reload();
  await expect(page.getByLabel('مدة صلاحية النقاط (يوم)')).toHaveValue('180');
  await expect(page.getByLabel('قيمة النقطة عند الاستبدال')).toHaveValue('0.20');
});

test('the Sahm Al-Khair rules are a settings tab while charity is on', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flags(page, true)).toBe(true);
  await page.goto('/admin/settings/operations');
  // follow(): the first client navigation from a fresh page can fail to commit on a loaded runner (helpers.ts).
  await follow(page, page.getByRole('navigation', { name: 'صفحات الإعدادات' }).getByRole('link', { name: 'سهم الخير' }), /\/admin\/settings\/charity$/);
  await expect(page.getByRole('heading', { level: 1, name: 'قواعد سهم الخير' })).toBeVisible();
  await expect(page.getByLabel('سعر السهم في الدفعة التالية (ر.س)')).toHaveValue('850.00');
  await page.getByRole('switch', { name: 'فتح الدفعة التالية تلقائيًا عند اكتمال الحالية' }).click();
  await pick(page.getByRole('combobox', { name: 'نوع ذبيحة الدفعة التالية' }), 'cow');
  await page.getByLabel('أقصى أسهم للمساهمة الواحدة').fill('51');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByText('من 1 إلى 50')).toBeVisible();
  await page.getByLabel('أقصى أسهم للمساهمة الواحدة').fill('3');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await toast(page, 'حُفظت قواعد سهم الخير');
  await page.reload();
  await expect(page.getByLabel('أقصى أسهم للمساهمة الواحدة')).toHaveValue('3');
  await expect(page.getByRole('switch', { name: 'فتح الدفعة التالية تلقائيًا عند اكتمال الحالية' })).toHaveAttribute('aria-checked', 'false');
});

test('membership tiers: platinum must be above gold, then saved and kept', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flags(page, true)).toBe(true);
  await page.goto('/admin/loyalty');
  const tiers = page.getByRole('form', { name: 'مستويات العضوية' });
  await expect(tiers.getByLabel('نقاط المستوى الذهبي')).toHaveValue('5000');
  await expect(tiers.getByLabel('نقاط المستوى البلاتيني')).toHaveValue('15000');
  await tiers.getByLabel('نقاط المستوى البلاتيني').fill('4000');
  await tiers.getByRole('button', { name: 'حفظ المستويات' }).click();
  await expect(tiers.getByText('يجب أن تكون أعلى من نقاط المستوى الذهبي')).toBeVisible();
  await tiers.getByLabel('نقاط المستوى الذهبي').fill('3000');
  await tiers.getByLabel('نقاط المستوى البلاتيني').fill('12000');
  await tiers.getByRole('button', { name: 'حفظ المستويات' }).click();
  await toast(page, 'حُفظت مستويات العضوية');
  await page.reload();
  await expect(page.getByRole('form', { name: 'مستويات العضوية' }).getByLabel('نقاط المستوى الذهبي')).toHaveValue('3000');
  // Back to the defaults, for the other loyalty tests of this run.
  await page.evaluate(() => fetch('/api/admin/loyalty/tiers', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{"goldTierPoints":5000,"platinumTierPoints":15000}' }));
});

test('a customer’s points: opened from the customer behind the loyalty flag, adjusted, and hidden from an admin without loyalty (QA U-13)', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/customers');
  await follow(page, page.getByRole('link', { name: 'سعد العتيبي' }), /\/admin\/customers\/[^/]+$/);
  await expect(page.getByRole('heading', { level: 1, name: 'سعد العتيبي' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'نقاط العميل' })).toHaveCount(0); // the flag is off
  const customer = page.url();
  await flags(page, true);
  await page.goto(customer);
  await follow(page, page.getByRole('link', { name: 'نقاط العميل' }), /\/admin\/customers\/[^/]+\/points$/);
  await expect(page.getByRole('heading', { level: 1, name: 'نقاط العميل' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'رصيد النقاط' })).toContainText('195');
  await expect(page.getByRole('region', { name: 'المستوى' })).toContainText('الفضي');
  await page.getByRole('button', { name: 'تعديل النقاط' }).click();
  const d = page.getByRole('dialog', { name: 'تعديل نقاط العميل' });
  await pick(d.getByRole('combobox', { name: 'نوع التعديل' }), 'debit');
  await d.getByLabel('عدد النقاط').fill('500');
  await d.getByLabel('السبب').fill('تصحيح');
  await d.getByRole('button', { name: 'خصم' }).click();
  await expect(d.getByText('العدد أكبر من الرصيد (195).')).toBeVisible();
  await d.getByLabel('عدد النقاط').fill('95');
  await d.getByRole('button', { name: 'خصم' }).click();
  await toast(page, 'خُصمت 95 نقطة');
  await expect(page.getByRole('region', { name: 'رصيد النقاط' })).toContainText('100');
  await expect(page.getByRole('table', { name: 'سجل النقاط' })).toContainText('تصحيح');

  // A finance-only admin: no loyalty, so the page is denied.
  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-finance' }]);
  await page.reload();
  await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
  await signInAs(context, ['admin']); // back to the owner, who turns the flags off
});
