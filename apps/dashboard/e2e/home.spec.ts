import { expect, test } from '@playwright/test';
import { signInAs } from './helpers';
import { pick } from './pickers';

test('the admin home shows today against yesterday, the days, the statuses, the top stores and what needs attention', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin');
  await expect(page.getByRole('heading', { level: 1, name: 'لوحة المعلومات' })).toBeVisible();
  const orders = page.getByRole('region', { name: 'طلبات اليوم', exact: true });
  await expect(orders).toContainText('128');
  await expect(orders).toContainText('12.3% عن أمس');
  await expect(page.getByRole('region', { name: 'إيراد اليوم', exact: true })).toContainText('48,350.00 ر.س');
  await expect(page.getByRole('region', { name: 'متوسط قيمة الطلب', exact: true })).toContainText('3.1% عن أمس');
  await expect(page.getByRole('region', { name: 'التسليم في الوقت', exact: true })).toContainText('2 نقطة عن أمس');
  await expect(page.getByRole('heading', { name: 'الطلبات خلال آخر 7 أيام' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ has: page.locator('.bg-ember') })).toHaveCount(1); // today
  await expect(page.getByRole('heading', { name: 'أعلى المتاجر مبيعًا خلال آخر 7 أيام' })).toBeVisible();
  // The complaints and finance features start off in the mock: no row for them (QA9 L-7).
  const attention = page.getByRole('region', { name: 'تحتاج انتباهك', exact: true });
  await expect(attention).toContainText('3 شحنات متعثرة');
  await expect(attention.getByRole('listitem')).toHaveCount(1);

  await pick(page.getByLabel('الفترة'), '30d');
  await expect(page.getByRole('heading', { name: 'الطلبات خلال آخر 30 أيام' })).toBeVisible();
});

test('the vendor home is the store own figures, without the admin cards', async ({ page, context }) => {
  await signInAs(context, ['vendor']);
  await page.goto('/vendor');
  await expect(page.getByRole('heading', { level: 1, name: 'لوحة متجرك' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'طلبات اليوم', exact: true })).toContainText('128');
  await expect(page.getByRole('region', { name: 'تحتاج انتباهك', exact: true })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'القائمة الرئيسية' }).locator('[aria-current=page]')).toHaveText('الرئيسية');
});

test('waiting orders open the first delivery day', async ({ page, context }) => {
  await signInAs(context, ['vendor']);
  await page.goto('/vendor');
  const review = page.getByRole('link', { name: 'راجع الطلبات الجديدة 1' });
  await expect(review).toHaveAttribute('href', /board\?date=\d{4}-\d{2}-\d{2}$/);
  await review.click();
  await expect(page.getByText('JZ-261110-0483', { exact: true })).toBeVisible();
});

for (const [state, label, href] of [
  ['quiet', 'لوحة الطلبات', '/vendor/orders/board'],
  ['empty', 'أضف أول منتج', '/vendor/products/new'],
  ['unpublished', 'منتجاتك بانتظار النشر. راجع المنتجات', '/vendor/products'],
] as const) {
  test(`store home: ${state}`, async ({ page, context }) => {
    await signInAs(context, ['vendor']);
    await page.goto('/vendor?store=' + state);
    await expect(page.getByRole('main').getByRole('link', { name: label, exact: true })).toHaveAttribute('href', href);
    if (state === 'empty') await expect(page.getByRole('region', { name: 'طلبات اليوم' })).toHaveCount(0);
    if (state === 'quiet') await expect(page.getByText('ما عندك طلبات جديدة الآن')).toBeVisible();
  });
}
