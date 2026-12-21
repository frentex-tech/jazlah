import { expect, test, type Page } from '@playwright/test';
import { signInAs } from './helpers';
import { pick } from './pickers';

// «مراجعة القصص» (#371, STY-API-1 #585) on the mocks (src/features/stories/backend.mock.ts): the tabs with their counts
// and the KPI row, publish, reject, hide, the settings, and Jazlah's own story behind `features.vendorStories`.

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const card = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name });
async function flag(page: Page, on: boolean) {
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vendorStories: v }) })).ok, on);
}

test('an ended story is under «منتهية», with its count, and out of «منشورة» (A-16)', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/stories');
  await expect(page.getByRole('tab', { name: 'منتهية' })).toContainText('1');
  await page.getByRole('tab', { name: 'منشورة' }).click();
  await expect(page.getByText('عرض نهاية الأسبوع على الحاشي')).toHaveCount(0);
  await page.getByRole('tab', { name: 'منتهية' }).click();
  const card = page.getByRole('listitem').filter({ hasText: 'عرض نهاية الأسبوع على الحاشي' });
  await expect(card).toContainText('منتهية');
});

test('publish one, reject one with a reason, and the counts follow', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/stories');
  await expect(page.getByRole('heading', { level: 1, name: 'مراجعة القصص' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'قيد المراجعة' })).toContainText('4');
  await expect(page.getByRole('region', { name: 'بانتظار المراجعة' })).toContainText('4');
  await expect(page.getByRole('region', { name: 'متوسط وقت المراجعة' })).toContainText('18 دقيقة');
  await expect(page.getByRole('region', { name: 'نقاط مُنحت' })).toContainText('3,200');
  await expect(card(page, 'أم فهد')).toContainText('مفطح العزيمة وصل طازج');
  await card(page, 'أم فهد').getByRole('button', { name: 'نشر' }).click();
  await expect(page.getByRole('status').getByText('نُشرت قصة أم فهد')).toBeVisible();
  await expect(card(page, 'أم فهد')).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'قيد المراجعة' })).toContainText('3');

  await card(page, 'خالد العتيبي').getByRole('button', { name: 'رفض' }).click();
  const dialog = page.getByRole('dialog', { name: 'رفض قصة خالد العتيبي' });
  await dialog.getByRole('button', { name: 'رفض القصة' }).click();
  await expect(dialog.getByText('اكتب سبب الرفض')).toBeVisible();
  await dialog.getByRole('button', { name: 'صورة غير واضحة' }).click();
  await dialog.getByRole('button', { name: 'رفض القصة' }).click();
  await expect(dialog).toBeHidden();
  await expect(card(page, 'خالد العتيبي')).toHaveCount(0);

  await page.getByRole('tab', { name: 'مرفوضة' }).click();
  await expect(card(page, 'خالد العتيبي')).toContainText('سبب الرفض: الصورة غير واضحة، شاركنا صورة أوضح للطلب.');
  await page.getByRole('tab', { name: 'منشورة' }).click();
  await expect(card(page, 'أم فهد')).toContainText('لا مشاهدات');
  await expect(card(page, 'أم فهد')).toContainText('تنتهي');
});

test('hide a published story with a reason; it moves to «مخفية»', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/stories');
  await page.getByRole('tab', { name: 'منشورة' }).click();
  await card(page, 'سعد').getByRole('button', { name: 'إخفاء قصة سعد' }).click();
  const dialog = page.getByRole('dialog', { name: 'إخفاء قصة سعد' });
  await dialog.getByLabel('سبب الإخفاء').fill('تعليق مسيء');
  await dialog.getByRole('button', { name: 'إخفاء القصة' }).click();
  await expect(page.getByRole('status').getByText('أُخفيت قصة سعد، وسيظهر السبب لصاحبها')).toBeVisible();
  await expect(card(page, 'سعد')).toHaveCount(0);
  await page.getByRole('tab', { name: 'مخفية' }).click();
  await expect(card(page, 'سعد')).toContainText('سبب الإخفاء: تعليق مسيء');
});

test('the settings: review mode and hours, checked before saving', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/stories');
  await page.getByRole('button', { name: 'إعدادات القصص' }).click();
  const dialog = page.getByRole('dialog', { name: 'إعدادات القصص' });
  await pick(dialog.getByLabel('طريقة المراجعة'), 'post');
  await dialog.getByLabel('مدة الظهور (بالساعات)').fill('200');
  await dialog.getByRole('button', { name: 'حفظ الإعدادات' }).click();
  await expect(dialog.getByText('أدخل عددًا من 1 إلى 168')).toBeVisible();
  await dialog.getByLabel('مدة الظهور (بالساعات)').fill('48');
  await dialog.getByRole('button', { name: 'حفظ الإعدادات' }).click();
  await expect(page.getByRole('status').getByText('تم حفظ إعدادات القصص')).toBeVisible();
  await expect(page.getByText('تُنشر القصص فور إرسالها.', { exact: false })).toBeVisible();

  // Back to the defaults for the other specs.
  await page.getByRole('button', { name: 'إعدادات القصص' }).click();
  await pick(dialog.getByLabel('طريقة المراجعة'), 'pre');
  await dialog.getByLabel('مدة الظهور (بالساعات)').fill('24');
  await dialog.getByRole('button', { name: 'حفظ الإعدادات' }).click();
  await expect(dialog).toBeHidden();
});

test('Jazlah story and the author filter only with vendorStories on', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/stories');
  await expect(page.getByRole('button', { name: 'قصة جديدة' })).toHaveCount(0);
  await expect(page.getByLabel('نوع الناشر')).toHaveCount(0);
  expect(await flag(page, true)).toBe(true);
  try {
    await page.reload();
    await page.getByRole('button', { name: 'قصة جديدة' }).click();
    const dialog = page.getByRole('dialog', { name: 'قصة جديدة من جزلة' });
    await dialog.getByRole('button', { name: 'نشر القصة' }).click();
    await expect(dialog.getByText('ارفع صورة أو فيديو')).toBeVisible();
    await dialog.locator('input[type=file]').setInputFiles({ name: 'offer.png', mimeType: 'image/png', buffer: PNG });
    await dialog.getByLabel('نص القصة (اختياري)').fill('عروض العيد من جزلة');
    await pick(dialog.getByLabel('عند الضغط تفتح'), 'store');
    await dialog.getByRole('button', { name: 'نشر القصة' }).click();
    await expect(dialog.getByText('اختر الوجهة')).toBeVisible();
    await pick(dialog.getByLabel('متجر', { exact: true }), { label: 'مجازر الفلاح' });
    await dialog.getByRole('button', { name: 'نشر القصة' }).click();
    await expect(page.getByRole('status').getByText('نُشرت قصة جزلة')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'منشورة' })).toHaveAttribute('aria-selected', 'true');
    await expect(card(page, 'عروض العيد من جزلة')).toContainText('جزلة · تفتح المتجر');

    await pick(page.getByLabel('نوع الناشر'), 'vendor');
    await expect(card(page, 'خصم 15% على النعيمي')).toBeVisible();
    await expect(card(page, 'عروض العيد من جزلة')).toHaveCount(0);
  } finally {
    await flag(page, false);
  }
});

test('not allowed', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, name: 'jz_at_admin', value: 'mock-at-admin-limited', httpOnly: true }]);
  await page.goto('/admin/stories');
  await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
});
