import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick, pickDate } from './pickers';
import { addDays, riyadhToday } from '../src/lib/date';

// Mock (src/features/operations/backend.mock.ts): settings seeded from 118:11181; closed days on the coming Friday and
// two days from today. One server and one mock store for the whole run: each test leaves ordering open again.

// The newest toast: an earlier one with the same text can still be up (they last 4 s).
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const save = (page: Page) => page.getByRole('button', { name: 'حفظ التغييرات' }).click();

const banner = (page: Page) => page.getByRole('status').filter({ hasText: 'استقبال الطلبات متوقف. يرى العملاء' });
const headerSwitch = (page: Page) => page.getByRole('banner').getByRole('switch', { name: 'إيقاف كل الطلبات' });

async function open(page: Page) {
  await page.goto('/admin/settings/operations');
  await expect(page.getByRole('heading', { level: 1, name: 'الإعدادات التشغيلية' })).toBeVisible();
}

test('every section edits, saves and reloads', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await open(page);
  await expect(page.getByRole('link', { name: 'التشغيل' })).toHaveAttribute('aria-current', 'page');

  // Capacity, cutoffs and lead days.
  await page.getByLabel('الحد الأقصى للطلبات يوميًا').fill('150');
  await page.getByLabel('آخر وقت للطلب: ذبيحة').fill('13:00');
  await page.getByLabel('أيام التجهيز المسبق: مناسبة').fill('4');
  // Delivery window and horizon; the preview follows.
  await page.getByLabel('بداية فترة التوصيل').fill('09:00');
  await page.getByLabel('نهاية فترة التوصيل').fill('12:00');
  await expect(page.getByText('يصل من 9:00 ص إلى 12:00 م')).toBeVisible(); // noon is «12:00 م» (QA N-2)
  await page.getByLabel('بداية فترة التوصيل').fill('15:00');
  await page.getByLabel('نهاية فترة التوصيل').fill('19:00');
  await expect(page.getByText('يصل من 3:00 م إلى 7:00 م')).toBeVisible(); // an afternoon window says «م», not «صباحًا»
  await page.getByLabel('عدد الأيام المتاحة للحجز').fill('10');
  // Fees, COD and complaints.
  await page.getByLabel('الحد الأدنى للطلب (ر.س)').fill('120');
  await page.getByLabel('رسوم التوصيل (ر.س)').fill('20.5');
  await page.getByLabel('أقصى مبلغ للطلب (ر.س)').fill('');
  await page.getByRole('checkbox', { name: 'طبخ' }).click();
  await pick(page.getByLabel('تأكيد الطلب'), 'review');
  await page.getByLabel('مدة قبول الشكوى (ساعة)').fill('72');
  await page.getByLabel('رقم واتساب').fill('+966 55 123 4567');
  await page.getByLabel('رقم الاتصال').fill('0123');
  await save(page);
  await expect(page.getByText('أدخل رقم جوال سعودي صحيحًا')).toBeVisible(); // refused on the page, nothing sent
  await page.getByLabel('رقم الاتصال').fill('9665 0000 0005');
  await save(page);
  await toast(page, 'تم حفظ الإعدادات التشغيلية');

  await page.reload();
  await expect(page.getByLabel('الحد الأقصى للطلبات يوميًا')).toHaveValue('150');
  await expect(page.getByLabel('آخر وقت للطلب: ذبيحة')).toHaveValue('13:00');
  await expect(page.getByLabel('أيام التجهيز المسبق: مناسبة')).toHaveValue('4');
  await expect(page.getByLabel('نهاية فترة التوصيل')).toHaveValue('19:00');
  await expect(page.getByLabel('عدد الأيام المتاحة للحجز')).toHaveValue('10');
  await expect(page.getByLabel('الحد الأدنى للطلب (ر.س)')).toHaveValue('120.00');
  await expect(page.getByLabel('رسوم التوصيل (ر.س)')).toHaveValue('20.50');
  await expect(page.getByLabel('أقصى مبلغ للطلب (ر.س)')).toHaveValue('');
  await expect(page.getByRole('checkbox', { name: 'طبخ' })).toBeChecked();
  await expect(page.getByLabel('تأكيد الطلب')).toHaveAttribute('data-value', 'review');
  await expect(page.getByLabel('مدة قبول الشكوى (ساعة)')).toHaveValue('72');
  await expect(page.getByLabel('رقم واتساب')).toHaveValue('0551234567');
  await expect(page.getByLabel('رقم الاتصال')).toHaveValue('0500000005');

  // The settings tabs (links) reach the coverage zones and back.
  await page.getByRole('link', { name: 'مناطق التغطية' }).click();
  await expect(page).toHaveURL(/\/admin\/settings\/coverage$/);
  await page.getByRole('link', { name: 'التشغيل' }).click();
  await expect(page).toHaveURL(/\/admin\/settings\/operations$/);
});

test('the English delivery preview reads as the app does: «Arrives 3:00 PM – 7:00 PM» (QA r4 Q-1)', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/en/admin/settings/operations');
  await page.getByLabel('Delivery window start').fill('15:00');
  await page.getByLabel('Delivery window end').fill('19:00');
  await expect(page.getByText('Arrives 3:00 PM – 7:00 PM')).toBeVisible(); // nothing saved: the preview only
});

test('validation on the page and the API errors on their fields', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await open(page);
  // 118:12848: a zero limit and «25:00».
  await page.getByLabel('الحد الأقصى للطلبات يوميًا').fill('0');
  await page.getByLabel('آخر وقت للطلب: طبخ').fill('25:00');
  await page.getByLabel('نهاية فترة التوصيل').fill('10:00');
  await save(page);
  await expect(page.getByText('يجب أن يكون الحد أكبر من صفر')).toBeVisible();
  await expect(page.getByText('أدخل وقتًا صحيحًا بصيغة 24 ساعة')).toBeVisible();
  await expect(page.getByText('يجب أن تكون النهاية بعد البداية')).toBeVisible();
  await expect(page.getByLabel('الحد الأقصى للطلبات يوميًا')).toHaveAttribute('aria-invalid', 'true');
  await page.getByRole('button', { name: 'إلغاء' }).click();
  await expect(page.getByText('يجب أن يكون الحد أكبر من صفر')).toHaveCount(0);

  // The API refuses a field the page let through: its VALIDATION_FAILED lands on that field.
  await page.route('**/api/admin/settings/operations', (route) =>
    route.request().method() === 'PATCH'
      ? route.fulfill({ status: 400, json: { code: 'VALIDATION_FAILED', details: [{ field: 'deliveryFeeHalalas', constraints: ['max'] }, { field: 'cutoffs.carcass.leadDays', constraints: ['max'] }] } })
      : route.fallback(),
  );
  await save(page);
  await toast(page, 'راجع الحقول المظللة بالأحمر.');
  await expect(page.getByLabel('رسوم التوصيل (ر.س)')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('أدخل مبلغًا صحيحًا بالريال')).toBeVisible();
  await expect(page.getByText('أدخل عدد أيام من 0 إلى 30')).toBeVisible();
});

test('add and remove a closed day', async ({ page, context }) => {
  const now = new Date();
  const today = riyadhToday(now);
  const yesterday = addDays(today, -1);
  // Stay beyond the mock's seeded days even if its server starts just after Riyadh midnight.
  const date = addDays(today, 8);
  await page.clock.setFixedTime(now);
  await signInAs(context, ['admin']);
  await open(page);

  await page.getByRole('button', { name: 'إضافة يوم مغلق' }).click();
  const dialog = page.getByRole('dialog', { name: 'إضافة يوم مغلق' });
  // A past day can't be picked; the reasons are required.
  await dialog.getByLabel('التاريخ').click();
  const grid = page.getByRole('grid');
  await expect(grid).toBeVisible();
  if (yesterday.slice(0, 7) !== today.slice(0, 7)) await page.getByRole('button', { name: 'الشهر السابق' }).click();
  await expect(grid.locator(`[data-date="${yesterday}"]`)).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(grid).toBeHidden();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'إضافة' }).click();
  await expect(dialog.getByText('اكتب السبب (100 حرف على الأكثر)')).toHaveCount(2);
  await pickDate(dialog.getByLabel('التاريخ'), date);
  await pick(dialog.getByLabel('ما يُغلق'), 'pickup');
  await dialog.getByLabel('السبب بالعربية').fill('صيانة الثلاجات');
  await dialog.getByLabel('السبب بالإنجليزية').fill('Fridge maintenance');
  await dialog.getByRole('button', { name: 'إضافة' }).click();
  await expect(dialog).toBeHidden();
  const row = page.getByRole('listitem').filter({ hasText: 'الاستلام فقط · صيانة الثلاجات' });
  await expect(row).toBeVisible();
  await save(page);
  await toast(page, 'تم حفظ الإعدادات التشغيلية');

  await page.reload();
  if (date.slice(0, 7) !== today.slice(0, 7)) await page.getByRole('button', { name: 'الشهر التالي' }).click();
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: /^إزالة / }).click();
  await expect(row).toHaveCount(0);
  await save(page);
  await toast(page, 'تم حفظ الإعدادات التشغيلية');
  await page.reload();
  if (date.slice(0, 7) !== today.slice(0, 7)) await page.getByRole('button', { name: 'الشهر التالي' }).click();
  await expect(row).toHaveCount(0);
});

test('pause from the header with a message: banner on every admin page, then resume', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/catalog/categories');
  const header = page.getByRole('banner');
  await headerSwitch(page).click();
  const dialog = page.getByRole('dialog', { name: 'إيقاف استقبال الطلبات؟' });
  // The API answers no message while ordering is open: the dialog starts empty and wants both.
  await expect(dialog.getByLabel('الرسالة التي تظهر للعملاء')).toHaveValue('');
  await dialog.getByLabel('الرسالة بالإنجليزية').fill('Closed for stock count until evening');
  await dialog.getByRole('button', { name: 'إيقاف الآن' }).click();
  await expect(dialog.getByText('اكتب الرسالة (200 حرف على الأكثر)')).toBeVisible();
  await dialog.getByLabel('الرسالة التي تظهر للعملاء').fill('متوقفون للجرد حتى المساء');
  await dialog.getByLabel('الرسالة بالإنجليزية').fill('Closed for stock count until evening');
  await dialog.getByRole('button', { name: 'إيقاف الآن' }).click();
  await toast(page, 'تم إيقاف استقبال الطلبات');
  await expect(banner(page)).toContainText('«متوقفون للجرد حتى المساء»');

  // Another admin page, loaded fresh: the switch, its badge and the banner.
  await page.goto('/admin/vendors');
  await expect(headerSwitch(page)).toBeChecked();
  await expect(header.getByText('الطلبات متوقفة')).toBeVisible();
  await expect(banner(page)).toContainText('متوقفون للجرد حتى المساء');

  // The operations page shows the paused card (118:11833) and resumes from its own switch.
  await page.goto('/admin/settings/operations');
  const card = page.getByRole('region', { name: 'استقبال الطلبات' });
  await expect(card.getByRole('heading', { name: 'استقبال الطلبات متوقف الآن' })).toBeVisible();
  await expect(card.getByLabel('الرسالة التي تظهر للعملاء')).toHaveValue('متوقفون للجرد حتى المساء');
  await card.getByRole('switch', { name: 'إيقاف استقبال الطلبات' }).click();
  await page.getByRole('dialog', { name: 'استئناف استقبال الطلبات؟' }).getByRole('button', { name: 'استئناف الآن' }).click();
  await toast(page, 'تم استئناف استقبال الطلبات');
  await expect(card.getByRole('heading', { name: 'استقبال الطلبات', exact: true })).toBeVisible();
  await expect(headerSwitch(page)).not.toBeChecked();
  await expect(banner(page)).toHaveCount(0);

  // Pausing from the card (118:12270), then resuming from the header.
  await card.getByRole('switch', { name: 'إيقاف استقبال الطلبات' }).click();
  await page.getByRole('dialog', { name: 'إيقاف استقبال الطلبات؟' }).getByRole('button', { name: 'إيقاف الآن' }).click();
  await expect(header.getByText('الطلبات متوقفة')).toBeVisible();
  await headerSwitch(page).click();
  await page.getByRole('dialog', { name: 'استئناف استقبال الطلبات؟' }).getByRole('button', { name: 'استئناف الآن' }).click();
  await expect(card.getByText('الطلبات مفتوحة')).toBeVisible();
});

test('a page save keeps the pause: paused from the header, another section saved, still paused with its message', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await open(page);
  const card = page.getByRole('region', { name: 'استقبال الطلبات' });

  // An empty card message is refused on the card itself, before any dialog.
  await card.getByLabel('الرسالة التي تظهر للعملاء').fill('');
  await card.getByLabel('الرسالة بالإنجليزية').fill('Paused');
  await card.getByRole('switch', { name: 'إيقاف استقبال الطلبات' }).click();
  await expect(card.getByText('اكتب الرسالة (200 حرف على الأكثر)')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await headerSwitch(page).click();
  const dialog = page.getByRole('dialog', { name: 'إيقاف استقبال الطلبات؟' });
  await dialog.getByLabel('الرسالة التي تظهر للعملاء').fill('عطل في التبريد');
  await dialog.getByLabel('الرسالة بالإنجليزية').fill('Cooling failure');
  await dialog.getByRole('button', { name: 'إيقاف الآن' }).click();
  await expect(card.getByLabel('الرسالة التي تظهر للعملاء')).toHaveValue('عطل في التبريد'); // follows the header
  await expect(card.getByLabel('الرسالة التي تظهر للعملاء')).toBeDisabled();

  await page.getByLabel('مدة قبول الشكوى (ساعة)').fill('36');
  await save(page);
  await toast(page, 'تم حفظ الإعدادات التشغيلية');
  await page.reload();
  await expect(page.getByLabel('مدة قبول الشكوى (ساعة)')).toHaveValue('36');
  await expect(headerSwitch(page)).toBeChecked();
  await expect(banner(page)).toContainText('عطل في التبريد');

  await headerSwitch(page).click();
  await page.getByRole('dialog', { name: 'استئناف استقبال الطلبات؟' }).getByRole('button', { name: 'استئناف الآن' }).click();
  await expect(banner(page)).toHaveCount(0);
});

test('per-vendor capacity: default override and a specific date', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/vendors');
  await follow(page, page.getByRole('table', { name: 'المتاجر' }).getByRole('link', { name: 'مجازر الفلاح', exact: true }), /\/admin\/vendors\/[^/]+$/);
  await page.getByRole('tab', { name: 'السعة' }).click();
  const panel = page.getByRole('tabpanel');
  await expect(panel.getByText('اتركه فارغًا لاستخدام سعة المنصة')).toHaveCount(2);

  await panel.getByLabel('الحد الأقصى للطلبات يوميًا').fill('0');
  await panel.getByRole('button', { name: 'حفظ السعة' }).click();
  await expect(panel.getByText('يجب أن يكون الحد أكبر من صفر')).toBeVisible();
  await panel.getByLabel('الحد الأقصى للطلبات يوميًا').fill('30');
  await panel.getByRole('button', { name: 'حفظ السعة' }).click();
  await toast(page, 'تم حفظ السعة الافتراضية للمتجر');

  await panel.getByRole('button', { name: 'إضافة تاريخ' }).click();
  const dialog = page.getByRole('dialog', { name: 'سعة تاريخ محدد' });
  await pickDate(dialog.getByLabel('التاريخ'), addDays(riyadhToday(), 5));
  await dialog.getByLabel('حد الذبائح').fill('3');
  await dialog.getByRole('button', { name: 'حفظ' }).click();
  await toast(page, 'تم حفظ سعة التاريخ');
  const table = panel.getByRole('table', { name: 'تواريخ محددة' });
  await expect(table.getByText('الافتراضي')).toBeVisible();
  await expect(table.getByText('3', { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole('tab', { name: 'السعة' }).click();
  await expect(page.getByRole('tabpanel').getByLabel('الحد الأقصى للطلبات يوميًا')).toHaveValue('30');
  await page.getByRole('tabpanel').getByRole('button', { name: /^إزالة / }).click();
  await toast(page, 'تمت إزالة التاريخ');
  await expect(page.getByText('لا توجد تواريخ محددة')).toBeVisible();
});

test('not allowed and load error states', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.route('**/api/admin/settings/operations', (route) => route.fulfill({ status: 502, json: { code: 'NETWORK' } }), { times: 1 });
  await page.goto('/admin/settings/operations');
  await expect(page.getByText('تعذّر تحميل الإعدادات التشغيلية')).toBeVisible();
  await page.getByRole('button', { name: 'إعادة المحاولة' }).click();
  await expect(page.getByRole('region', { name: 'استقبال الطلبات' })).toBeVisible();

  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);
  await page.goto('/admin/settings/operations');
  await expect(page.getByText('ليست لديك صلاحية تعديل الإعدادات التشغيلية')).toBeVisible();
  // The pause state is public (client settings): the switch stays; changing it is refused.
  await headerSwitch(page).click();
  const dialog = page.getByRole('dialog', { name: 'إيقاف استقبال الطلبات؟' });
  await dialog.getByLabel('الرسالة التي تظهر للعملاء').fill('جرد');
  await dialog.getByLabel('الرسالة بالإنجليزية').fill('Stock count');
  await dialog.getByRole('button', { name: 'إيقاف الآن' }).click();
  await toast(page, 'ليست لديك صلاحية إيقاف الطلبات');
  await expect(headerSwitch(page)).not.toBeChecked();
});
