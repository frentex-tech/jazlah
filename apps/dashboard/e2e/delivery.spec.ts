import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick } from './pickers';

// Mock (src/features/delivery/backend.mock.ts): the shipments are the orders mock's delivery orders from «جاهز» on;
// JZ-261109-0480 is on its way (cash 89.00), JZ-261107-0473 delivered with 234.00 cash the courier still holds. One
// mock store for the run: the failed move is retried so the order ends where it started.

const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();
const toast = (page: Page, text: string) => expect(page.getByRole('status').filter({ hasText: text })).toBeVisible();

test('shipments: a failed delivery is highlighted, rescheduled from its row and sent again; the order moves with it', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin');
  await follow(page, nav(page).getByRole('link', { name: 'التوصيل' }), /\/admin\/delivery$/);
  const table = page.getByRole('table', { name: 'الشحنات' });
  const row = table.getByRole('row').filter({ hasText: '#11090480' });
  await expect(row).toContainText('في الطريق');
  await expect(row).toContainText('ماجد الحربي');
  await expect(row).toContainText('89.00');
  await expect(row.getByRole('link', { name: 'JZ-261109-0480' })).toBeVisible(); // the order number, linked for the owner

  await page.getByRole('button', { name: 'تحديث حالة الشحنة 11090480' }).click();
  const dialog = page.getByRole('dialog');
  await pick(dialog.getByRole('combobox', { name: 'الحالة الجديدة' }), 'failed');
  await dialog.getByRole('button', { name: 'تحديث الحالة' }).click();
  await toast(page, 'صارت الشحنة: تعذّر التوصيل');
  await expect(row).toContainText('تعذّر التوصيل');
  await expect(row).toHaveClass(/bg-danger-bg/);

  await pick(page.getByRole('combobox', { name: 'الحالة' }), 'failed');
  await expect(table.getByRole('row')).toHaveCount(2); // the header and the failed one

  // Rescheduled from the row (QA U-6): the order stays failed and a new shipment waits for its courier, as the API.
  await page.getByRole('button', { name: 'إعادة جدولة الشحنة 11090480' }).click();
  const moveDay = page.getByRole('dialog', { name: 'إعادة جدولة الطلب JZ-261109-0480' });
  await expect(moveDay.getByRole('option', { name: 'الموعد الحالي' })).toHaveCount(0);
  await moveDay.getByRole('button', { name: 'حفظ الموعد' }).click();
  await toast(page, 'تم حفظ الموعد الجديد');
  await expect(page.getByText('لا شحنات تطابق التصفية')).toBeVisible(); // no longer «تعذّر التوصيل»
  await page.getByRole('button', { name: 'مسح الفلاتر', exact: true }).first().click();
  await expect(row).toContainText('بانتظار مندوب');

  // Back where it started for the specs after this one: the same courier, then on its way.
  await page.getByRole('button', { name: 'تعيين مندوب للشحنة 11090480' }).click();
  await dialog.getByLabel('اسم المندوب').fill('ماجد الحربي');
  await dialog.getByLabel('جوال المندوب').fill('551234567');
  await dialog.getByRole('button', { name: 'حفظ' }).click();
  await toast(page, 'عُيّن المندوب');
  for (const [to, label] of [['picked_up', 'استلمها المندوب'], ['in_transit', 'في الطريق']] as const) {
    await page.getByRole('button', { name: 'تحديث حالة الشحنة 11090480' }).click();
    await pick(dialog.getByRole('combobox', { name: 'الحالة الجديدة' }), to);
    await dialog.getByRole('button', { name: 'تحديث الحالة' }).click();
    await toast(page, `صارت الشحنة: ${label}`);
  }
  await expect(row).toContainText('في الطريق');

  await follow(page, page.getByRole('navigation', { name: 'صفحات التوصيل' }).getByRole('link', { name: 'التوصيل الفاشل' }), /\/admin\/orders\?view=failed$/);
  await expect(page.getByRole('group', { name: 'عروض محفوظة' }).getByRole('button', { name: 'تعذّر التسليم' })).toHaveAttribute('aria-pressed', 'true');
});

test('cash on delivery: a settlement of the held cash, then its receipt', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/delivery');
  await follow(page, page.getByRole('navigation', { name: 'صفحات التوصيل' }).getByRole('link', { name: 'تسويات الدفع عند الاستلام' }), /\/admin\/delivery\/cod$/);
  await expect(page.getByRole('region', { name: 'نقد لم يُسوَّ' })).toContainText('234.00');
  const create = page.getByRole('button', { name: 'إنشاء تسوية' });
  await expect(create).toBeDisabled();
  await page.getByRole('checkbox', { name: 'اختيار الشحنة 11070473' }).check();
  await create.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('شحنة واحدة بمبلغ');
  await dialog.getByRole('button', { name: 'إنشاء تسوية' }).click();
  await expect(dialog.getByText('مطلوب')).toBeVisible();
  await dialog.getByLabel('مرجع التسوية').fill('RCPT-1201');
  await dialog.getByRole('button', { name: 'إنشاء تسوية' }).click();
  await toast(page, 'أُنشئت التسوية بمبلغ');
  await expect(page.getByRole('region', { name: 'بانتظار الاستلام', exact: true })).toContainText('234.00');
  await expect(page.getByRole('table', { name: 'تسويات الدفع عند الاستلام' })).toContainText('في تسوية بانتظار الاستلام');

  const batch = page.getByRole('region', { name: 'تسويات بانتظار الاستلام' }).getByRole('listitem');
  await batch.getByRole('button', { name: 'تأكيد الاستلام' }).click();
  await toast(page, 'سُجّل استلام النقد.');
  await expect(page.getByText('لا نقد بانتظار التسوية')).toBeVisible();
});

test('an admin without the delivery permission sees the not-allowed state', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);
  for (const url of ['/admin/delivery', '/admin/delivery/cod']) {
    await page.goto(url);
    await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
  }
});
