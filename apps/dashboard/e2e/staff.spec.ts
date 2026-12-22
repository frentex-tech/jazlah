import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick } from './pickers';

// Mock (src/features/staff/backend.mock.ts): «mock-at-admin» is the owner, «…-finance» a finance-only admin. One mock
// store for the run: the flags (staff and finance) are turned on here and off again after each test.

async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  await page.evaluate(async (v) => fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ staffRoles: v, finance: v }) }), on);
  await page.reload(); // the layout reads the flags
}
const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const asFinance = (context: BrowserContext) =>
  context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-finance' }]);

test.afterEach(async ({ page }) => {
  await flag(page, false);
});

test('a finance-only admin sees only finance, and every other page is denied', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await flag(page, true); // as the owner: the finance pages are behind their flag
  await asFinance(context);
  await page.goto('/admin/finance');
  await expect(nav(page).getByRole('link')).toHaveText(['المالية']);
  await page.goto('/admin/orders');
  await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  // Home (where sign-in lands) without overview: the first menu page the role opens (QA R-U-2).
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/finance$/);
  await expect(page.getByText('ليست لديك صلاحية')).toHaveCount(0);
  await signInAs(context, ['admin']); // back to the owner, who turns the flags off
});

test('a finance-only admin causes no refused reads, and sees no pause switch (QA U-22)', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await flag(page, true);
  await asFinance(context);
  const refused: string[] = [];
  page.on('response', (r) => r.status() === 403 && refused.push(r.url()));
  await page.goto('/admin/finance');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'إيقاف كل الطلبات' })).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(refused).toEqual([]);
  await signInAs(context, ['admin']);
});

test('staff: invite, change role and deactivate', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await flag(page, true);
  await follow(page, nav(page).getByRole('link', { name: 'الموظفون والصلاحيات' }), /\/admin\/staff$/);
  await expect(page.getByRole('heading', { level: 1, name: 'الموظفون' })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'يوسف البلوي' })).toContainText('موقوف');

  await page.getByRole('button', { name: 'دعوة موظف' }).click();
  const invite = page.getByRole('dialog', { name: 'دعوة موظف' });
  await invite.getByRole('button', { name: 'إرسال الدعوة' }).click();
  await expect(invite.getByText('اكتب اسم الموظف.')).toBeVisible();
  await invite.getByLabel('الاسم').fill('سارة المطيري');
  await invite.getByLabel('رقم الجوال').fill('551234567');
  await pick(invite.getByRole('combobox', { name: 'الدور' }), { label: 'دعم العملاء' });
  await invite.getByRole('button', { name: 'إرسال الدعوة' }).click();
  await toast(page, 'أُرسلت الدعوة إلى سارة المطيري');
  const row = page.getByRole('row').filter({ hasText: 'سارة المطيري' });
  await expect(row).toContainText('دعم العملاء');

  await page.getByRole('button', { name: 'تعديل سارة المطيري' }).click();
  const edit = page.getByRole('dialog', { name: 'سارة المطيري' });
  await pick(edit.getByRole('combobox', { name: 'الدور' }), { label: 'المالية' });
  await edit.getByRole('switch', { name: 'الحساب نشط' }).click();
  await edit.getByRole('button', { name: 'حفظ' }).click();
  await toast(page, 'تم حفظ التغييرات');
  await expect(row).toContainText('المالية');
  await expect(row).toContainText('موقوف');
});

test('roles: the matrix saves a changed role and the audit log shows the diff', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await flag(page, true);
  await page.goto('/admin/staff/roles');
  await expect(page.getByRole('heading', { level: 1, name: 'مصفوفة الصلاحيات' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'المالك: الطلبات' })).toBeDisabled();
  const cell = page.getByRole('checkbox', { name: 'مشرف توصيل: الشكاوى' });
  await expect(cell).not.toBeChecked();
  await cell.check();
  await expect(page.getByText('دور واحد معدّل')).toBeVisible();
  await page.getByRole('button', { name: 'تراجع' }).click();
  await expect(cell).not.toBeChecked();
  await cell.check();
  await page.getByRole('button', { name: 'حفظ التغييرات' }).click();
  await toast(page, 'تم حفظ الصلاحيات');
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'مشرف توصيل: الشكاوى' })).toBeChecked();

  await follow(page, nav(page).getByRole('link', { name: 'سجل التدقيق' }), /\/admin\/audit-log$/);
  await expect(page.getByRole('heading', { level: 1, name: 'سجل التدقيق' })).toBeVisible();
  await follow(page, page.getByRole('row').filter({ hasText: 'مشرف توصيل' }).getByRole('link', { name: 'تعديل صلاحيات دور' }), /\/admin\/audit-log\/[^/]+$/);
  await expect(page.getByRole('heading', { level: 1, name: /^تعديل صلاحيات دور #A-/ })).toBeVisible();
  // The areas show by their names, not the API's keys (QA A-6).
  const areas = (side: string) => page.locator('section').filter({ hasText: side }).locator('div').filter({ hasText: 'الصلاحيات' }).last();
  await expect(areas('قبل التعديل')).toHaveText(/الطلبات، التوصيل/);
  await expect(areas('بعد التعديل')).toContainText('الشكاوى');
  await expect(page.locator('main')).not.toContainText(/orders|delivery|complaints/);

  // A feature flag change shows the feature's name and on/off.
  await page.goto('/admin/audit-log');
  await follow(page, page.getByRole('link', { name: 'تشغيل أو إيقاف ميزات' }), /\/admin\/audit-log\/[^/]+$/);
  await expect(page.locator('section').filter({ hasText: 'قبل التعديل' })).toContainText(/المحفظة\s*متوقفة/);
  await expect(page.locator('section').filter({ hasText: 'بعد التعديل' })).toContainText(/المحفظة\s*مفعّلة/);

  // An entry with no snapshot.
  await page.goto('/admin/audit-log');
  await follow(page, page.getByRole('link', { name: 'تحويل مستحقات تاجر' }), /\/admin\/audit-log\/[^/]+$/);
  await expect(page.getByText('لا توجد تفاصيل')).toBeVisible();
});
