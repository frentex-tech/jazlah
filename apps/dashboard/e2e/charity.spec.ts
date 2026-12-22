import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick, pickDate } from './pickers';

// Mock (src/features/charity/backend.mock.ts): batches 125 and 124 open, 123 and 122 full, 121 executed. One mock store
// for the run: the flag is turned on here and off again at the end.

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ charity: v }) })).ok, on);
}
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();

test.afterEach(async ({ page }) => {
  await flag(page, false);
});

test('Sahm Al-Khair is hidden while its flag is off', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin');
  await expect(nav(page).getByRole('link', { name: 'سهم الخير' })).toHaveCount(0);
  await page.goto('/admin/charity');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
});

test('batches by status with this month figures, and a new batch is opened', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin');
  await follow(page, nav(page).getByRole('link', { name: 'سهم الخير' }), /\/admin\/charity$/);
  await expect(page.getByRole('heading', { level: 1, name: 'دفعات سهم الخير' })).toBeVisible();
  await expect(page.getByRole('tab', { name: /مفتوحة/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('link', { name: 'الدفعة 124' })).toBeVisible();
  await expect(page.getByText('5 من 7')).toBeVisible();
  await expect(page.getByRole('region', { name: 'أسهم مباعة هذا الشهر' })).toBeVisible();

  await page.getByRole('tab', { name: /بانتظار الذبح/ }).click();
  await expect(page.getByRole('link', { name: 'الدفعة 123' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'رفع التوثيق' }).first()).toBeVisible();
  await page.getByRole('tab', { name: /مكتملة/ }).click();
  await expect(page.getByRole('link', { name: 'الدفعة 121' })).toBeVisible();

  await page.getByRole('button', { name: 'فتح دفعة جديدة' }).click();
  const dialog = page.getByRole('dialog', { name: 'فتح دفعة جديدة' });
  await pick(dialog.getByRole('combobox', { name: 'نوع الذبيحة' }), 'cow');
  await dialog.getByLabel('عدد الأسهم').fill('101');
  await dialog.getByRole('button', { name: 'فتح الدفعة' }).click();
  await expect(dialog.getByText('عدد الأسهم من 1 إلى 100')).toBeVisible();
  await expect(dialog.getByText('هذا الحقل مطلوب')).toBeVisible();
  await dialog.getByLabel('عدد الأسهم').fill('7');
  await dialog.getByLabel('سعر السهم (ر.س)').fill('450');
  await dialog.getByRole('button', { name: 'فتح الدفعة' }).click();
  await toast(page, 'فُتحت الدفعة 126');
  await expect(page.getByRole('tab', { name: /مفتوحة/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('link', { name: 'الدفعة 126' })).toBeVisible();
});

test('a full batch gets its proof and is executed; the detail lists contributions and proof', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/charity');
  await page.getByRole('tab', { name: /بانتظار الذبح/ }).click();
  await page.getByRole('row', { name: /الدفعة 123/ }).getByRole('button', { name: 'رفع التوثيق' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'رفع توثيق الدفعة' })).toBeVisible();
  await expect(page.getByText('حاشي · 7 أسهم · 7 مساهمين')).toBeVisible();

  await page.getByRole('button', { name: 'إرسال للمساهمين' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'أضف صورة أو فيديو واحدًا على الأقل' })).toBeVisible();
  await page.locator('input[type=file][aria-label="صور التوزيع"]').setInputFiles({ name: 'distribution.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('img', { name: 'distribution.png' })).toBeVisible();
  await expect(page.getByText('جارٍ الرفع…')).toHaveCount(0);
  // The optional execution details, checked on the page: the area both or neither, families a positive number.
  await page.getByLabel('منطقة التوزيع (عربي)').fill('حي النسيم');
  await page.getByLabel('عدد الأسر المستفيدة').fill('0');
  await page.getByRole('button', { name: 'إرسال للمساهمين' }).click();
  await expect(page.getByText('اكتب المنطقة بالعربي والإنجليزي، أو اتركهما فارغتين')).toBeVisible();
  await expect(page.getByText('رقم من 1 إلى 100,000')).toBeVisible();
  await page.getByLabel('منطقة التوزيع (إنجليزي)').fill('Al Naseem');
  await page.getByLabel('عدد الأسر المستفيدة').fill('١٢');
  await pickDate(page.getByLabel('تاريخ الذبح'), new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date()));
  await page.getByRole('button', { name: 'إرسال للمساهمين' }).click();
  await page.getByRole('dialog', { name: 'إرسال التوثيق للمساهمين؟' }).getByRole('button', { name: 'إرسال للمساهمين' }).click();
  await toast(page, 'وصل التوثيق لمساهمي الدفعة 123');

  await expect(page.getByRole('heading', { level: 1, name: 'الدفعة 123' })).toBeVisible();
  await expect(page.getByRole('complementary').getByText('مكتملة')).toBeVisible();
  await expect(page.getByRole('img', { name: 'صورة التوثيق 1' })).toBeVisible();
  await expect(page.getByRole('complementary')).toContainText('التوزيع: حي النسيم');
  await expect(page.getByRole('complementary')).toContainText('الأسر المستفيدة: 12');
  await expect(page.getByRole('complementary')).toContainText('الذبح:');
  await expect(page.getByRole('table', { name: 'المساهمات' }).getByText('عن والدي رحمه الله').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'رفع التوثيق' })).toHaveCount(0);
});
