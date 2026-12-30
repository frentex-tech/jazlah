import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';

// #168 part B, from docs/contracts/v11-part5/visits.md §5.4 (settings and vendor switch, open while `visits` is off, §1).
// The mock seeds §5.4's settings, the platform row «جزلة» (on, 50 ر.س, farm set), «مزرعة الوادي» (off, no farm) and a
// suspended store. One mock store for the run: each test puts back what it changed. Every flag starts off.

const UI = {
  tab: 'زيارات المزارع',
  save: 'حفظ',
  saved: 'تم حفظ إعدادات الزيارات',
  invalid: 'راجع الحقول المحددة',
  denied: 'ليست لديك صلاحية',
  closed: 'مغلق افتراضيًا',
  noFarm: 'المزرعة مو محددة',
} as const;
const PLATFORM = '9e000000-0000-4000-8000-000000000001'; // the admin-vendors mock's JAZLA, shared by the visits mocks

const tabs = (page: Page) => page.getByRole('navigation', { name: 'صفحات الإعدادات' });
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
const row = (page: Page, name: string) => page.getByRole('listitem', { name, exact: true });
const saveTemplate = async (page: Page) => {
  await page.getByRole('button', { name: UI.save, exact: true }).click();
  await expect(page.getByText(UI.saved, { exact: true })).toBeVisible();
};
const limited = (context: BrowserContext) =>
  context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);

test('the visits tab shows with the flag off and loads the §5.4 seed', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/settings/operations');
  await follow(page, tabs(page).getByRole('link', { name: UI.tab }), /\/admin\/settings\/visits$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.tab })).toBeVisible();
  await expect(field(page, 'بداية الموعد 1 يوم الأحد')).toHaveValue('09:00');
  await expect(field(page, 'نهاية الموعد 2 يوم الأحد')).toHaveValue('19:00');
  await expect(field(page, 'عدد الزوار في الموعد 1 يوم الأحد')).toHaveValue('20');
  await expect(field(page, 'بداية الموعد 1 يوم الجمعة')).toHaveValue('16:00');
  await expect(field(page, 'بداية الموعد 2 يوم الجمعة')).toHaveCount(0);
  await expect(page.getByText('موعدان · 9:00 ص – 7:00 م').first()).toBeVisible(); // the shared time format, never raw HH:mm
  await expect(field(page, 'أقصى عدد زوار في الحجز')).toHaveValue('10');
  await expect(field(page, 'الحجز مسبقًا حتى (أيام)')).toHaveValue('30');
  await expect(field(page, 'أقل مهلة قبل الموعد (دقائق)')).toHaveValue('60');
  await expect(field(page, 'مهلة دفع العربون (ساعات)')).toHaveValue('48');

  const items = page.getByRole('list', { name: 'المتاجر والزيارات' }).getByRole('listitem');
  await expect(items.first()).toHaveAccessibleName('جزلة'); // platform first
  await expect(row(page, 'جزلة')).toContainText('متجر المنصة');
  await expect(row(page, 'جزلة')).toContainText('50.00 ر.س');
  await expect(row(page, 'جزلة')).toContainText('متاحة للعملاء');
  await expect(row(page, 'مزرعة الوادي')).toContainText(UI.noFarm);
  await expect(row(page, 'مزرعة الوادي')).toContainText('الزيارات مو مفعّلة');
  await expect(row(page, 'ملحمة النخيل')).toContainText('موقوف');
  await expect(row(page, 'ملحمة النخيل')).toContainText('المتجر موقوف');

  await page.getByRole('button', { name: 'غير مفعّلة', exact: true }).click();
  await expect(row(page, 'جزلة')).toHaveCount(0);
  await expect(row(page, 'مزرعة الوادي')).toBeVisible();
});

test('edit a slot, remove a day\'s slots and save: both persist after a reload', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/settings/visits');
  await field(page, 'عدد الزوار في الموعد 1 يوم الأحد').fill('25');
  await field(page, 'نهاية الموعد 1 يوم الأحد').fill('11:30');
  await page.getByRole('button', { name: 'حذف الموعد 1 يوم الجمعة' }).click();
  await expect(page.getByText(UI.closed, { exact: true })).toBeVisible();
  await saveTemplate(page);
  await page.reload();
  await expect(field(page, 'عدد الزوار في الموعد 1 يوم الأحد')).toHaveValue('25');
  await expect(field(page, 'نهاية الموعد 1 يوم الأحد')).toHaveValue('11:30');
  await expect(page.getByText(UI.closed, { exact: true })).toBeVisible();

  // Back to the seed.
  await field(page, 'عدد الزوار في الموعد 1 يوم الأحد').fill('20');
  await field(page, 'نهاية الموعد 1 يوم الأحد').fill('12:00');
  await page.getByRole('button', { name: 'إضافة موعد يوم الجمعة' }).click();
  await field(page, 'بداية الموعد 1 يوم الجمعة').fill('16:00');
  await field(page, 'نهاية الموعد 1 يوم الجمعة').fill('19:00');
  await saveTemplate(page);
  await page.reload();
  await expect(field(page, 'بداية الموعد 1 يوم الجمعة')).toHaveValue('16:00');
  await expect(page.getByText(UI.closed, { exact: true })).toHaveCount(0);
});

test('an invalid slot shows its field error and blocks the save', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/settings/visits');
  const end = field(page, 'نهاية الموعد 1 يوم الاثنين');
  await end.fill('08:00');
  await expect(end).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('النهاية لازم تكون بعد البداية', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: UI.save, exact: true }).click();
  await expect(page.getByText(UI.invalid, { exact: true })).toBeVisible();

  await end.fill('12:00');
  const start = field(page, 'بداية الموعد 1 يوم الثلاثاء');
  await start.fill('09:10');
  await expect(start).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('اختر وقت بخطوات 15 دقيقة', { exact: true })).toBeVisible();
  await field(page, 'مهلة دفع العربون (ساعات)').fill('169'); // 1–168
  await page.getByRole('button', { name: UI.save, exact: true }).click();
  await expect(field(page, 'مهلة دفع العربون (ساعات)')).toHaveAttribute('aria-invalid', 'true');

  await page.reload();
  await expect(field(page, 'نهاية الموعد 1 يوم الاثنين')).toHaveValue('12:00');
  await expect(field(page, 'بداية الموعد 1 يوم الثلاثاء')).toHaveValue('09:00');
  await expect(field(page, 'مهلة دفع العربون (ساعات)')).toHaveValue('48');
});

test('a vendor\'s visits switch persists after a reload', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/settings/visits');
  const sw = page.getByRole('switch', { name: 'تفعيل الزيارات لـ مزرعة الوادي' });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await sw.click();
  await expect(page.getByText('تم تفعيل الزيارات لـ مزرعة الوادي', { exact: true })).toBeVisible();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await expect(row(page, 'مزرعة الوادي')).toContainText('حدد موقع المزرعة عشان تظهر للعملاء'); // on, but no farm
  await page.reload();
  await expect(page.getByRole('switch', { name: 'تفعيل الزيارات لـ مزرعة الوادي' })).toHaveAttribute('aria-checked', 'true');

  await page.getByRole('switch', { name: 'تفعيل الزيارات لـ مزرعة الوادي' }).click();
  await expect(page.getByText('تم إيقاف الزيارات لـ مزرعة الوادي', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('switch', { name: 'تفعيل الزيارات لـ مزرعة الوادي' })).toHaveAttribute('aria-checked', 'false');
});

test('the edit sheet sets the fee, the fee credit and the farm; clearing the farm takes it off', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/settings/visits');
  await page.getByRole('button', { name: 'تعديل زيارات مزرعة الوادي' }).click();
  const sheet = page.getByRole('dialog', { name: 'زيارات مزرعة الوادي' });
  await sheet.getByLabel('رسوم الزيارة (ر.س)').fill('25');
  await sheet.getByLabel('تنخصم الرسوم من شراء الحيوان بعد الزيارة').check();
  await sheet.getByLabel('خط العرض').fill('40'); // 16–33
  await sheet.getByLabel('خط الطول').fill('47.25');
  await sheet.getByLabel('عنوان المزرعة (اختياري)').fill('مزرعة الوادي، الخرج');
  await sheet.getByLabel('تعليمات الوصول (عربي)').fill('  ادخل من البوابة الشرقية  ');
  await expect(sheet.getByText('23 / 500', { exact: true })).toBeVisible(); // trimmed count
  await sheet.getByRole('button', { name: UI.save, exact: true }).click();
  await expect(sheet.getByText('خط العرض من 16 إلى 33', { exact: true })).toBeVisible();
  await sheet.getByLabel('خط العرض').fill('24.15');
  await sheet.getByRole('button', { name: UI.save, exact: true }).click();
  await expect(page.getByText('تم حفظ زيارات مزرعة الوادي', { exact: true })).toBeVisible();
  await expect(sheet).toHaveCount(0);
  await page.reload();
  const r = row(page, 'مزرعة الوادي');
  await expect(r).toContainText('25.00 ر.س');
  await expect(r).toContainText('تنخصم من شراء الحيوان');
  await expect(r).toContainText('مزرعة الوادي، الخرج');
  await expect(r).toContainText('تعليمات الوصول: ادخل من البوابة الشرقية');
  await expect(r).toContainText('الزيارات مو مفعّلة'); // the sheet never turns visits on

  // Back to the seed: free, no credit, no farm.
  await page.getByRole('button', { name: 'تعديل زيارات مزرعة الوادي' }).click();
  await sheet.getByLabel('رسوم الزيارة (ر.س)').fill('0');
  await sheet.getByLabel('تنخصم الرسوم من شراء الحيوان بعد الزيارة').uncheck();
  await sheet.getByRole('button', { name: 'إزالة موقع المزرعة' }).click();
  await sheet.getByRole('button', { name: UI.save, exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await page.reload();
  await expect(row(page, 'مزرعة الوادي')).toContainText(UI.noFarm);
  await expect(row(page, 'مزرعة الوادي')).toContainText('الزيارة مجانية');
});

test('?vendor=<id> opens that vendor\'s edit sheet', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto(`/admin/settings/visits?vendor=${PLATFORM}`);
  const sheet = page.getByRole('dialog', { name: 'زيارات جزلة' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByLabel('رسوم الزيارة (ر.س)')).toHaveValue('50.00');
  await expect(sheet.getByLabel('خط العرض')).toHaveValue('24.7136');
  await expect(sheet.getByLabel('تعليمات الوصول (English)')).toHaveValue('Use the north gate and call on arrival');
});

test('an admin without the settings area gets the denied state', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await limited(context);
  await page.goto('/admin/settings/visits');
  await expect(page.getByText(UI.denied, { exact: true })).toBeVisible();
  await expect(field(page, 'أقصى عدد زوار في الحجز')).toHaveCount(0);
});
