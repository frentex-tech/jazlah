import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick } from './pickers';

// adha §4.1 on the vendor product (QA F-2): with the `adha` flag the vendor's form offers «أضحية» (never «طبق مطبوخ»),
// a draft saves it, and on a published product the type is part of the edit the admin reviews. The flag is turned off
// after each test; the published product's edit is rejected at the end, so the other specs find it as it was.

const RIBEYE = 'b1000000-0000-4000-8000-000000000001'; // ريب آي بقري طازج, published («مجازر الفلاح»)
const STEAK = 'b1000000-0000-4000-8000-000000000007'; // ستيك مخلّل بالثوم, draft (a draft save always sends the PUT)
const RUN = Date.now().toString(36).slice(-4);
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
// Always a fresh load of /admin: the page may still be navigating (a save, a reload), and evaluating there is a race.
const adhaFlag = async (page: Page, on: boolean) => {
  await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adha: v }) })).ok, on);
};

test.beforeEach(async ({ context }) => {
  await signInAs(context, ['vendor', 'admin']);
});
test.afterEach(async ({ page }) => {
  expect(await adhaFlag(page, false)).toBe(true);
});

test('flag off: the vendor form has no order type, and a draft save sends none', async ({ page }) => {
  await page.goto(`/vendor/products/${STEAK}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^ستيك مخلّل بالثوم/);
  await expect(page.getByRole('heading', { name: 'نوع الطلب' })).toHaveCount(0);
  const sent = page.waitForRequest((r) => r.method() === 'PUT' && r.url().endsWith(`/api/vendor/products/${STEAK}`));
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
  expect((await sent).postDataJSON()).not.toHaveProperty('orderType');
});

test('flag on: a new draft offers ready meat and «أضحية», wants a cut, and saves as adha', async ({ page }) => {
  expect(await adhaFlag(page, true)).toBe(true);
  await page.goto('/vendor/products');
  await follow(page, page.getByRole('link', { name: 'إضافة منتج' }), /\/vendor\/products\/new$/);
  await page.getByLabel('النوع', { exact: true }).click();
  await expect(page.getByRole('option')).toHaveText(['لحم جاهز', 'أضحية']);
  await page.getByRole('option', { name: 'أضحية' }).click();
  await expect(page.getByLabel('النوع', { exact: true })).toHaveAccessibleDescription(/تحتاج طريقة تقطيع واحدة على الأقل/);

  const name = `أضحية المورد ${RUN}`;
  await page.getByLabel('اسم المنتج', { exact: true }).fill(name);
  await page.getByLabel('اسم المنتج بالإنجليزية').fill('Vendor sacrifice');
  await pick(page.getByLabel('التصنيف', { exact: true }), { label: 'الأغنام' });
  await page.getByRole('button', { name: 'إضافة حجم' }).click();
  await page.getByLabel('وزن الحجم 1 بالجرام').fill('20000');
  await page.getByLabel('سعر الحجم 1').fill('1500');
  const cuts = page.getByRole('group', { name: 'طرق التقطيع' });
  await expect(cuts.getByRole('button', { pressed: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'منتج الأضحية يحتاج طريقة تقطيع واحدة على الأقل' })).toBeVisible();
  await expect(page).toHaveURL(/\/products\/new$/);

  await cuts.getByRole('button').first().click();
  const sent = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/vendor/products'));
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
  expect((await sent).postDataJSON()).toMatchObject({ orderType: 'adha' });
  await toast(page, `تم حفظ ${name}`);
  await expect(page).toHaveURL(/\/vendor\/products\/[0-9a-f-]{36}$/);
  // Open the saved product by its address (goto waits for the load; a reload or goBack racing the save did not).
  const saved = page.url();
  await page.goto(saved);
  await expect(page.getByLabel('النوع', { exact: true })).toHaveText(/أضحية/);

  // Flag off: the saved type stays listed, the API refuses to keep it, and the field says why.
  expect(await adhaFlag(page, false)).toBe(true);
  await page.goto(saved);
  const type = page.getByLabel('النوع', { exact: true });
  await expect(type).toHaveText(/أضحية/);
  await expect(type).toHaveAccessibleDescription(/فلا يُحفظ المنتج أضحية/);
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
  await expect(type).toHaveAccessibleDescription(/خدمة الأضاحي غير مفعّلة حاليًا، اختر نوعًا آخر\./);
});

test('flag on: on a published product the type is an edit: the warning, the change request, and the admin dialog', async ({ page }) => {
  expect(await adhaFlag(page, true)).toBe(true);
  await page.goto(`/vendor/products/${RIBEYE}`);
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText(/^ريب آي بقري طازج/);
  const liveName = (await heading.innerText()).trim();
  const warning = page.getByText('سيُعاد مراجعة المنتج', { exact: false });
  await expect(page.getByLabel('النوع', { exact: true })).toHaveText(/لحم جاهز/);
  await expect(warning).toHaveCount(0);
  await pick(page.getByLabel('النوع', { exact: true }), 'adha');
  await expect(warning).toBeVisible();
  const sent = page.waitForRequest((r) => r.method() === 'PUT' && r.url().endsWith(`/api/vendor/products/${RIBEYE}`));
  await page.getByRole('button', { name: 'حفظ التعديلات' }).click();
  expect((await sent).postDataJSON()).toMatchObject({ orderType: 'adha' });
  await toast(page, `أُرسل تعديل ${liveName} للمراجعة`);
  // The proposed type stays in the form when the page is opened again.
  await page.goto(`/vendor/products/${RIBEYE}`);
  await expect(page.getByLabel('النوع', { exact: true })).toHaveText(/أضحية/);

  await page.goto('/admin/catalog/review');
  await page.getByRole('button', { name: `مراجعة ${liveName}`, exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('definition').filter({ hasText: /^أضحية$/ })).toBeVisible();
  await expect(dialog.getByText('نوع الطلب', { exact: true }).first()).toBeVisible();
  await expect(dialog.getByRole('definition').filter({ hasText: /نوع الطلب/ })).toBeVisible(); // «التعديلات»
  // Rejected, so the ribeye stays ready meat for the other specs.
  await dialog.getByLabel('سبب الرفض (يظهر للبائع)').fill('اختبار نوع الأضحية');
  await dialog.getByRole('button', { name: 'رفض مع السبب' }).click();
  await expect(dialog).toHaveCount(0);
  await page.goto(`/vendor/products/${RIBEYE}`);
  await expect(page.getByLabel('النوع', { exact: true })).toHaveText(/لحم جاهز/);
});
