import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick } from './pickers';

// Mocks (src/features/complaints/backend.mock.ts, src/features/wallet/backend.mock.ts): three open complaints, C-3021
// urgent with photos. One mock store for the run: flags are turned on here and off again at the end.

// From the page (its cookies; the masked phone cookie is not a valid header for page.request). Opens the panel first.
async function flags(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ complaints: v, wallet: v }) })).ok, on);
}
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();

test.afterEach(async ({ page }) => {
  await flags(page, false);
});

test('complaints are hidden while their flag is off', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin');
  await expect(nav(page).getByRole('link', { name: 'الشكاوى' })).toHaveCount(0);
  await page.goto('/admin/complaints');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
});

test('the queue filters, and a complaint is resolved with a wallet refund', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flags(page, true)).toBe(true);
  await page.goto('/admin');
  await follow(page, nav(page).getByRole('link', { name: 'الشكاوى' }), /\/admin\/complaints$/);
  await expect(page.getByRole('heading', { level: 1, name: 'الشكاوى' })).toBeVisible();
  await expect(page.getByRole('link', { name: '#C-3021' })).toBeVisible();

  await page.getByRole('searchbox', { name: 'بحث', exact: true }).fill('سعد');
  await expect(page.getByRole('link', { name: '#C-3020' })).toBeVisible();
  await expect(page.getByRole('link', { name: '#C-3021' })).toHaveCount(0);
  await page.getByRole('button', { name: 'مسح الكل', exact: true }).click();

  await follow(page, page.getByRole('link', { name: '#C-3021' }), /\/admin\/complaints\/[^/]+$/);
  await expect(page.getByRole('heading', { level: 1, name: 'الشكوى #C-3021' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'صور الشكوى' }).getByRole('listitem')).toHaveCount(3);

  // The reply comes first.
  await page.getByRole('button', { name: 'استرجاع 430.00 ر.س' }).click();
  await expect(page.getByText('اكتب الرد على العميل أولًا.')).toBeVisible();
  await page.getByLabel('نص الرد').fill('نعتذر عن ذلك. سنسترجع المبلغ كاملًا.');

  await page.getByRole('button', { name: 'استرجاع 430.00 ر.س' }).click();
  const dialog = page.getByRole('dialog', { name: 'استرجاع المبلغ' });
  await dialog.getByLabel('مبلغ الاسترجاع (ر.س)').fill('500');
  await dialog.getByRole('button', { name: 'استرجاع' }).click();
  await expect(dialog.getByText('أدخل مبلغًا من 0 حتى 430.00 ر.س.')).toBeVisible();
  await dialog.getByLabel('مبلغ الاسترجاع (ر.س)').fill('100');
  await pick(dialog.getByRole('combobox', { name: 'وجهة الاسترجاع' }), 'wallet');
  await dialog.getByRole('button', { name: 'استرجاع' }).click();
  await toast(page, 'تم استرجاع 100.00 ر.س وإغلاق الشكوى');
  await expect(page.getByRole('heading', { name: 'تم الحل: استرجاع 100.00 ر.س' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'استرجاع المبلغ' })).toHaveCount(0);

  // The refund is in the customer's wallet, with a manual debit on top.
  await follow(page, page.getByRole('link', { name: 'محفظة العميل' }), /\/admin\/customers\/[^/]+\/wallet$/);
  await expect(page.getByRole('heading', { level: 1, name: 'محفظة العميل' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'الرصيد الحالي' })).toContainText('263.00 ر.س');
  await expect(page.getByText('استرداد الشكوى C-3021')).toBeVisible();

  await page.getByRole('button', { name: 'تعديل الرصيد' }).click();
  const adjust = page.getByRole('dialog', { name: 'تعديل رصيد المحفظة' });
  await pick(adjust.getByRole('combobox', { name: 'نوع التعديل' }), 'debit');
  await adjust.getByLabel('المبلغ (ر.س)').fill('300');
  await adjust.getByLabel('السبب').fill('تصحيح رصيد');
  await adjust.getByRole('button', { name: 'خصم' }).click();
  await expect(adjust.getByText('المبلغ أكبر من الرصيد (263.00 ر.س).')).toBeVisible();
  await adjust.getByLabel('المبلغ (ر.س)').fill('63');
  await adjust.getByRole('button', { name: 'خصم' }).click();
  await toast(page, 'خُصم 63.00 ر.س من المحفظة');
  await expect(page.getByRole('region', { name: 'الرصيد الحالي' })).toContainText('200.00 ر.س');
  await expect(page.getByText('تصحيح رصيد')).toBeVisible();
});

test('a complaint is escalated, assigned and rejected', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await flags(page, true);
  await page.goto('/admin/complaints');
  await follow(page, page.getByRole('link', { name: '#C-3019' }), /\/admin\/complaints\/[^/]+$/);
  await page.getByRole('button', { name: 'تصعيد' }).click();
  // The queue is newest first (the list contract), so the dialog promises the badge, not a place at the top (#1137).
  await expect(page.getByRole('dialog')).toContainText('تصبح الشكوى عاجلة وتظهر بعلامة «عاجلة» في الطابور.');
  await page.getByRole('dialog').getByRole('button', { name: 'تصعيد' }).click();
  await toast(page, 'أصبحت الشكوى عاجلة');
  await expect(page.getByRole('button', { name: 'تصعيد' })).toHaveCount(0);

  await pick(page.getByRole('combobox', { name: 'المسؤول' }), { label: 'فهد القحطاني' });
  await toast(page, 'تم تعيين المسؤول');

  await page.getByLabel('نص الرد').fill('التأخير بسبب ظروف الطقس، نعتذر.');
  await page.getByRole('button', { name: 'رفض الشكوى' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'رفض' }).click();
  await toast(page, 'رُفضت الشكوى');
  await expect(page.getByRole('heading', { name: 'رُفضت الشكوى' })).toBeVisible();
});
