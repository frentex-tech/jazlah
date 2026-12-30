import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick } from './pickers';

// Mock (src/features/content/backend.mock.ts): two banners (the first live and opening «المناسبات», the second scheduled),
// one pop-up and the terms page (version 3). An access token ending in «-limited» is refused. One mock store for the run:
// the flag is turned on here and off after each test.

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  await page.evaluate(async (v) => fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: v }) }), on);
  await page.reload();
}
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const tabs = (page: Page) => page.getByRole('navigation', { name: 'صفحات التسويق' });

test.beforeEach(async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await flag(page, true);
});
test.afterEach(async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await flag(page, false);
});

test('banners: add one with both images and a link, reorder it to the top, switch it off and delete it', async ({ page }) => {
  await page.goto('/admin/marketing/coupons');
  await follow(page, tabs(page).getByRole('link', { name: 'البانرات' }), /\/admin\/marketing\/banners$/);
  const list = page.getByRole('list', { name: 'البانرات' });
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(list.getByRole('listitem', { name: 'البانر 1' })).toContainText('يظهر الآن');
  await expect(list.getByRole('listitem', { name: 'البانر 2' })).toContainText('مجدول');

  await page.getByRole('button', { name: 'بانر جديد' }).click();
  const dialog = page.getByRole('dialog', { name: 'بانر جديد' });
  await dialog.getByRole('button', { name: 'إضافة البانر' }).click();
  await expect(dialog.getByText('ارفع الصورة.')).toHaveCount(2);
  const files = dialog.locator('input[type=file]');
  await files.nth(0).setInputFiles({ name: 'eid-ar.png', mimeType: 'image/png', buffer: PNG });
  await files.nth(1).setInputFiles({ name: 'eid-en.png', mimeType: 'image/png', buffer: PNG });
  await files.nth(2).setInputFiles({ name: 'eid-ar-phone.png', mimeType: 'image/png', buffer: PNG }); // optional
  await pick(dialog.getByRole('combobox', { name: 'يفتح عند الضغط' }), 'url');
  await dialog.getByLabel('رابط الصفحة').fill('http://jazla-sa.com');
  await dialog.getByRole('button', { name: 'إضافة البانر' }).click();
  await expect(dialog.getByText('اكتب رابطًا صحيحًا يبدأ بـ https://')).toBeVisible();
  await dialog.getByLabel('رابط الصفحة').fill('https://jazla-sa.com/ar/eid/');
  await expect(dialog.getByText('eid-en.png')).toBeVisible();
  await expect(dialog.locator('bdi[dir=ltr]', { hasText: 'eid-en.png' })).toBeVisible(); // QA P5U-6: never «png.eid-en» in RTL
  await expect(dialog.getByText('eid-ar-phone.png')).toBeVisible();
  await dialog.getByRole('button', { name: 'إضافة البانر' }).click();
  await toast(page, 'أُضيف البانر.');
  await expect(list.getByRole('listitem')).toHaveCount(3);
  await expect(list.getByRole('listitem', { name: 'البانر 3' })).toContainText('صفحة ويب: https://jazla-sa.com/ar/eid/');

  // The phone image is kept when the banner is opened again, and can be taken off on its own.
  await list.getByRole('listitem', { name: 'البانر 3' }).getByRole('button', { name: 'تعديل' }).click();
  const edit = page.getByRole('dialog', { name: 'تعديل البانر' });
  await edit.getByRole('button', { name: 'إزالة صورة الجوال' }).click();
  await edit.getByRole('button', { name: 'حفظ' }).click();
  await toast(page, 'حُفظ البانر.');
  await list.getByRole('listitem', { name: 'البانر 3' }).getByRole('button', { name: 'تعديل' }).click();
  await expect(edit.getByText('صورة الجوال العربية (اختيارية)')).toBeVisible();
  await expect(edit.getByRole('button', { name: 'إزالة صورة الجوال' })).toHaveCount(0);
  await edit.getByRole('button', { name: 'إلغاء' }).click();

  await page.getByRole('button', { name: 'رفع البانر 3' }).click();
  await toast(page, 'حُفظ الترتيب.');
  await page.getByRole('button', { name: 'رفع البانر 2' }).click();
  await expect(list.getByRole('listitem', { name: 'البانر 1' })).toContainText('https://jazla-sa.com/ar/eid/');
  await page.reload();
  await expect(list.getByRole('listitem', { name: 'البانر 1' })).toContainText('https://jazla-sa.com/ar/eid/'); // saved

  await list.getByRole('listitem', { name: 'البانر 1' }).getByRole('switch').click();
  await expect(list.getByRole('listitem', { name: 'البانر 1' })).toContainText('متوقف');
  await page.getByRole('button', { name: 'حذف البانر 1' }).click();
  await page.getByRole('dialog', { name: 'حذف البانر؟' }).getByRole('button', { name: 'حذف' }).click();
  await toast(page, 'حُذف البانر.');
  await expect(list.getByRole('listitem')).toHaveCount(2);
});

test('pop-ups: add a daily one, then edit its audience, switch it off and delete it', async ({ page }) => {
  await page.goto('/admin/marketing/popups');
  await expect(page.getByRole('listitem', { name: 'خصم الطلب الأول' })).toContainText('العملاء الجدد فقط');
  await page.getByRole('button', { name: 'نافذة جديدة' }).click();
  const dialog = page.getByRole('dialog', { name: 'نافذة منبثقة جديدة' });
  await dialog.getByRole('button', { name: 'إضافة النافذة' }).click();
  await expect(dialog.getByText('هذا الحقل مطلوب.')).toHaveCount(4);
  await dialog.getByLabel('العنوان بالعربية').fill('عروض العيد');
  await dialog.getByLabel('العنوان بالإنجليزية').fill('Eid offers');
  await dialog.getByLabel('النص بالعربية').fill('ذبائح العيد بأسعار خاصة');
  await dialog.getByLabel('النص بالإنجليزية').fill('Eid sacrifices at special prices');
  await pick(dialog.getByRole('combobox', { name: 'مرات الظهور' }), 'daily');
  await pick(dialog.getByRole('combobox', { name: 'يفتح عند الضغط' }), 'occasions');
  await dialog.getByRole('button', { name: 'إضافة النافذة' }).click();
  await toast(page, 'أُضيفت النافذة.');
  const item = page.getByRole('listitem', { name: 'عروض العيد' });
  await expect(item).toContainText('مرة كل يوم');
  await expect(item).toContainText('كل العملاء');
  await expect(item).toContainText('يظهر الآن');

  await page.getByRole('button', { name: 'تعديل عروض العيد' }).click();
  const edit = page.getByRole('dialog', { name: 'تعديل النافذة' });
  await pick(edit.getByRole('combobox', { name: 'تظهر لـ' }), 'new');
  await edit.getByRole('switch', { name: 'مفعّلة' }).click();
  await edit.getByRole('button', { name: 'حفظ' }).click();
  await toast(page, 'حُفظت النافذة.');
  await expect(item).toContainText('العملاء الجدد فقط');
  await expect(item).toContainText('متوقف');
  await page.getByRole('button', { name: 'حذف عروض العيد' }).click();
  await page.getByRole('dialog', { name: 'حذف النافذة؟' }).getByRole('button', { name: 'حذف' }).click();
  await expect(item).toHaveCount(0);
});

test('pages: write the FAQ in both languages with its preview, and save a new version', async ({ page }) => {
  await page.goto('/admin/content');
  await expect(page).toHaveURL(/\/admin\/content\/pages$/);
  const pages = page.getByRole('navigation', { name: 'الصفحات الثابتة' });
  await expect(pages.getByRole('button', { name: /الشروط والأحكام/ })).toContainText('الإصدار 3');
  await expect(page.getByRole('region', { name: 'المعاينة' }).getByRole('heading', { name: 'الشروط والأحكام' })).toBeVisible();

  await pages.getByRole('button', { name: /الأسئلة الشائعة/ }).click();
  await expect(pages.getByRole('button', { name: /الأسئلة الشائعة/ })).toContainText('لم تُكتب بعد');
  await page.getByLabel('النص بالعربية (Markdown)').fill('## كيف أطلب؟\n\nاختر **المتجر** ثم المنتج.\n\n- الدفع بالبطاقة\n- الدفع عند الاستلام');
  const preview = page.getByRole('region', { name: 'المعاينة' });
  await expect(preview.getByRole('heading', { name: 'كيف أطلب؟' })).toBeVisible();
  await expect(preview.getByRole('listitem')).toHaveCount(2);
  await expect(preview.locator('strong')).toHaveText('المتجر');

  await page.getByRole('button', { name: 'حفظ الصفحة' }).click();
  await expect(page.getByText('اكتب نص الصفحة باللغتين.')).toBeVisible(); // the English is missing: its tab opens
  await page.getByLabel('النص بالإنجليزية (Markdown)').fill('## How do I order?\n\nPick a **store**, then a product.');
  await page.getByRole('button', { name: 'حفظ الصفحة' }).click();
  await toast(page, 'حُفظت الصفحة، الإصدار 1.');
  await expect(pages.getByRole('button', { name: /الأسئلة الشائعة/ })).toContainText('الإصدار 1');
});

test('an admin without the marketing permission sees the denied state', async ({ page, context }) => {
  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);
  for (const url of ['/admin/marketing/banners', '/admin/marketing/popups', '/admin/content/pages']) {
    await page.goto(url);
    await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
  }
});

test('the flag hides the content pages and their tabs', async ({ page }) => {
  await flag(page, false);
  await page.goto('/admin/marketing/coupons');
  await expect(page.getByRole('link', { name: 'البانرات' })).toHaveCount(0);
  await page.goto('/admin/marketing/banners');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
  await page.goto('/admin/content/pages');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
});
