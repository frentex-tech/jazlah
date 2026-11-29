import { expect, test, type Page } from '@playwright/test';
import { ADMIN, signInTo, toast, WADI_ID } from './helpers';

// SCH-DSH-1 (#70) against the real API (SCH-API-2, #69): on a seeded vendor's capacity tab an admin sets the default
// limits, adds a future day's limits and removes them again; each step read back from the API (dashboard route).
const CAP = `/api/admin/vendors/${WADI_ID}/capacity`;
const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date(Date.now() + 3 * 86_400_000));
type Capacity = { ordersPerDay: number | null; carcassesPerDay: number | null; days: { date: string; ordersLimit: number | null; carcassesLimit: number | null }[] };
const read = async (page: Page) => {
  const r = await page.request.get(CAP);
  expect(r.ok(), await r.text()).toBe(true);
  return (await r.json()) as Capacity;
};

test('vendor capacity: default limits, one day added and removed', async ({ page }) => {
  await signInTo(page, 'admin', ADMIN);
  // Until SCH-API-2 is merged its routes are 501 stubs: skip rather than fail the job; it runs for real once they land.
  const probe = await page.request.get(CAP);
  test.skip(probe.status() === 501, 'SCH-API-2 #69 not merged: 501');
  expect(probe.ok(), await probe.text()).toBe(true);

  await page.goto(`/admin/vendors/${WADI_ID}`);
  await page.getByRole('tab', { name: 'السعة' }).click();
  const panel = page.getByRole('tabpanel');
  await panel.getByLabel('الحد الأقصى للطلبات يوميًا').fill('33');
  await panel.getByLabel('الحد الأقصى للذبائح يوميًا').fill('4');
  await panel.getByRole('button', { name: 'حفظ السعة' }).click();
  await toast(page, 'تم حفظ السعة الافتراضية للمتجر');
  expect(await read(page)).toMatchObject({ ordersPerDay: 33, carcassesPerDay: 4 });

  await panel.getByRole('button', { name: 'إضافة تاريخ' }).click();
  const dialog = page.getByRole('dialog', { name: 'سعة تاريخ محدد' });
  await dialog.getByLabel('التاريخ').fill(DAY);
  await dialog.getByLabel('حد الطلبات').fill('7');
  await dialog.getByRole('button', { name: 'حفظ' }).click();
  await toast(page, 'تم حفظ سعة التاريخ');
  const days = panel.getByRole('table', { name: 'تواريخ محددة' });
  await expect(days.getByText('7', { exact: true })).toBeVisible();
  expect((await read(page)).days.find((d) => d.date === DAY)).toMatchObject({ ordersLimit: 7, carcassesLimit: null });

  await panel.getByRole('button', { name: /^إزالة / }).click();
  await toast(page, 'تمت إزالة التاريخ');
  await expect(panel.getByText('لا توجد تواريخ محددة')).toBeVisible();
  expect((await read(page)).days.find((d) => d.date === DAY)).toMatchObject({ ordersLimit: null, carcassesLimit: null });

  // Leave the seeded vendor on the platform default for the other specs.
  await panel.getByLabel('الحد الأقصى للطلبات يوميًا').fill('');
  await panel.getByLabel('الحد الأقصى للذبائح يوميًا').fill('');
  await panel.getByRole('button', { name: 'حفظ السعة' }).click();
  await toast(page, 'تم حفظ السعة الافتراضية للمتجر');
  expect(await read(page)).toMatchObject({ ordersPerDay: null, carcassesPerDay: null });
});
