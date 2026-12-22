import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';

// ADM-DSH-2 (#114) on the mocks (src/features/orders/backend.mock.ts, src/features/customers/backend.mock.ts): saved
// views, the CSV export, the courier of a delivery order, and customers with block/unblock.

const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();

test('saved views set the filters, and the export saves a CSV with one BOM', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/orders');
  const views = page.getByRole('group', { name: 'عروض محفوظة' });
  await views.getByRole('button', { name: 'تعذّر التسليم' }).click();
  await expect(views.getByRole('button', { name: 'تعذّر التسليم' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('الحالة: تعذّر التسليم')).toBeVisible();
  await views.getByRole('button', { name: 'الدفع عند الاستلام للمراجعة' }).click();
  await expect(page.getByText('الدفع: عند الاستلام')).toBeVisible();
  await expect(page.getByRole('link', { name: 'فتح الطلب JZ-261110-0483' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'فتح الطلب JZ-261109-0480' })).toHaveCount(0);

  await page.getByRole('button', { name: 'مسح الكل', exact: true }).click();
  await page.getByRole('button', { name: 'تصدير' }).click();
  const dialog = page.getByRole('dialog', { name: 'تصدير الطلبات' });
  await expect(dialog).toBeVisible();
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'تصدير' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^orders-\d{4}-\d{2}-\d{2}-\d{4}-\d{2}-\d{2}\.csv$/);
  const text = await readFile((await file.path())!, 'utf8');
  expect(text.startsWith('\uFEFFnumber,')).toBe(true);
  expect(text.startsWith('\uFEFF\uFEFF')).toBe(false);
  await toast(page, 'نُزّل ملف الطلبات');
});

test('a courier is assigned to a delivery order on its way', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/orders');
  await follow(page, page.getByRole('link', { name: 'فتح الطلب JZ-261109-0480' }), /\/admin\/orders\/[^/]+$/);
  const courier = page.getByRole('region', { name: 'المندوب' });
  await expect(courier).toContainText('ماجد الحربي');
  await courier.getByRole('button', { name: 'تغيير المندوب' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('اسم المندوب').fill('');
  await dialog.getByRole('button', { name: 'حفظ' }).click();
  await expect(dialog.getByText('اكتب اسم المندوب')).toBeVisible();
  await dialog.getByLabel('اسم المندوب').fill('خالد العنزي');
  await dialog.getByLabel('جوال المندوب').fill('598765432');
  await dialog.getByRole('button', { name: 'حفظ' }).click();
  await toast(page, 'عُيّن المندوب');
  await expect(courier).toContainText('خالد العنزي');
  await expect(courier).toContainText('+966598765432');
});

test('the refund-pending view, the internal note and the full history (ADM-DSH-2)', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/orders');
  await page.getByRole('group', { name: 'عروض محفوظة' }).getByRole('button', { name: 'بانتظار الاسترداد' }).click();
  await expect(page.getByRole('link', { name: 'فتح الطلب JZ-261107-0474' })).toBeVisible(); // returned, card part held
  await expect(page.getByRole('link', { name: 'فتح الطلب JZ-261109-0480' })).toHaveCount(0);
  await expect(page.getByRole('columnheader', { name: 'المتبقي للاسترداد' })).toBeVisible(); // QA7 V-2
  await follow(page, page.getByRole('link', { name: 'فتح الطلب JZ-261107-0474' }), /\/admin\/orders\/[^/]+$/);
  await expect(page.getByRole('region', { name: 'السجل الكامل' })).toContainText('الحالة: مرتجع');
  const note = page.getByRole('region', { name: 'ملاحظة داخلية' });
  await note.getByLabel('الملاحظة').fill('اتصل بالعميل قبل الاسترداد');
  await note.getByRole('button', { name: 'حفظ الملاحظة' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'حُفظت الملاحظة' })).toBeVisible();
  await page.reload();
  await expect(note.getByLabel('الملاحظة')).toHaveValue('اتصل بالعميل قبل الاسترداد');
  await note.getByLabel('الملاحظة').fill('');
  await note.getByRole('button', { name: 'حفظ الملاحظة' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'حُذفت الملاحظة' })).toBeVisible();
});

test('customers: search, detail with last orders, block with a reason and unblock', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin');
  await follow(page, page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first().getByRole('link', { name: 'العملاء' }), /\/admin\/customers$/);
  await expect(page.getByRole('heading', { level: 1, name: 'العملاء' })).toBeVisible();
  await page.getByRole('searchbox', { name: 'بحث', exact: true }).fill('العتيبي');
  await expect(page.getByRole('link', { name: 'نورة القحطاني' })).toHaveCount(0);
  await follow(page, page.getByRole('link', { name: 'سعد العتيبي' }), /\/admin\/customers\/[^/]+$/);

  await expect(page.getByRole('heading', { level: 1, name: 'سعد العتيبي' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'متوسط الطلب' })).toContainText('284.17 ر.س');
  await expect(page.getByRole('table', { name: 'آخر الطلبات' }).getByRole('link', { name: 'JZ-261110-0482' })).toBeVisible();

  await page.getByRole('button', { name: 'تعليق الحساب' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'تعليق حساب سعد العتيبي؟' });
  await dialog.getByRole('button', { name: 'تعليق الحساب' }).click();
  await expect(dialog.getByText('اكتب سبب التعليق')).toBeVisible();
  await dialog.getByLabel('سبب التعليق').fill('طلبات وهمية متكررة');
  await dialog.getByRole('button', { name: 'تعليق الحساب' }).click();
  await toast(page, 'عُلّق الحساب');
  await expect(page.getByRole('complementary')).toContainText('طلبات وهمية متكررة');

  await page.getByRole('button', { name: 'إلغاء التعليق' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'إلغاء التعليق' }).click();
  await toast(page, 'أُلغي تعليق الحساب');
  await expect(page.getByRole('complementary').getByText('نشط')).toBeVisible();
});
