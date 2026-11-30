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
  // Complaints and payouts are null in the API: no row for them.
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

test('stories: publish one, reject one with a reason, and an empty tab', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/stories');
  await expect(page.getByRole('heading', { level: 1, name: 'مراجعة القصص' })).toBeVisible();
  const card = (name: string) => page.getByRole('listitem').filter({ hasText: name });
  await expect(card('أم فهد')).toContainText('مفطح العزيمة وصل طازج');
  await card('أم فهد').getByRole('button', { name: 'نشر' }).click();
  await expect(page.getByRole('status').getByText('نُشرت قصة أم فهد')).toBeVisible();
  await expect(card('أم فهد')).toHaveCount(0);

  await card('خالد العتيبي').getByRole('button', { name: 'رفض' }).click();
  const dialog = page.getByRole('dialog', { name: 'رفض قصة خالد العتيبي' });
  await dialog.getByRole('button', { name: 'رفض القصة' }).click();
  await expect(dialog.getByText('اكتب سبب الرفض')).toBeVisible();
  await dialog.getByRole('button', { name: 'صورة غير واضحة' }).click();
  await dialog.getByRole('button', { name: 'رفض القصة' }).click();
  await expect(dialog).toBeHidden();
  await expect(card('خالد العتيبي')).toHaveCount(0);

  await page.getByRole('tab', { name: 'مرفوضة' }).click();
  await expect(card('خالد العتيبي')).toContainText('سبب الرفض: الصورة غير واضحة، شاركنا صورة أوضح للطلب.');
  await page.getByRole('tab', { name: 'منشورة' }).click();
  await expect(card('أم فهد')).toBeVisible();
});
