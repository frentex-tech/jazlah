import { expect, test, type Page } from '@playwright/test';
import { ADMIN, signIn } from './helpers';

// LOC-DSH-1 acceptance against the real API. The seed has «وسط وشمال الرياض» (46.55–46.85 E, 24.60–24.85 N) around
// the map's centre; the zone drawn here is west of it, so only the new zone can cover its middle.
const API_URL = process.env.API_URL ?? 'http://localhost:3000';
const MAP = 'خريطة مناطق التغطية';

async function mapClick(page: Page, x: number, y: number) {
  const box = (await page.getByRole('application', { name: MAP }).boundingBox())!;
  await page.mouse.move(box.x + x, box.y + y, { steps: 3 });
  await page.mouse.click(box.x + x, box.y + y);
  await page.waitForTimeout(200);
}

async function openEditor(page: Page) {
  await page.goto('/admin/settings/coverage');
  await expect(page.getByRole('heading', { level: 1, name: 'مناطق التغطية' })).toBeVisible();
  await expect(page.getByRole('application', { name: MAP })).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
}

/** Clicks the map in test mode and checks the shown result against GET /v1/public/coverage/check on the API. */
async function testPointMatchesApi(page: Page, x: number, y: number) {
  await mapClick(page, x, y);
  const result = page.getByRole('status').filter({ hasText: /التغطية/ });
  await expect(result).not.toContainText('جارٍ التحقق');
  const [lat, lng] = (await result.locator('p[dir=ltr]').innerText()).split(',').map(Number);
  const api = await (await fetch(`${API_URL}/v1/public/coverage/check?lat=${lat}&lng=${lng}`)).json();
  await expect(result).toContainText(api.covered ? `داخل التغطية: ${api.zone.name.ar}` : 'خارج التغطية');
  return api as { covered: boolean; zone: { name: { ar: string } } | null };
}

test.beforeEach(async ({ page }) => {
  // The seed's admin review account (docs/frontend/auth.md).
  // signIn asks again when the API's resend wait refuses a code right after the previous spec's.
  await page.goto('/login');
  await signIn(page, ADMIN);
  await expect(page).toHaveURL(/\/admin$/);
});

test('the seeded zone is listed from the API', async ({ page }) => {
  await openEditor(page);
  await expect(page.getByRole('cell', { name: 'وسط وشمال الرياض', exact: true })).toBeVisible();
});

test('draw and save: the zone persists in the API and renders on reload; the test point matches the API', async ({ page }) => {
  await openEditor(page);
  const name = `منطقة قبول ${Date.now()}`;
  await page.getByRole('button', { name: 'منطقة جديدة' }).first().click();
  for (const [x, y] of [[150, 300], [300, 300], [300, 420], [150, 420], [150, 300]]) await mapClick(page, x, y);
  await page.getByLabel('الاسم بالعربية').fill(name);
  await page.getByLabel('الاسم بالإنجليزية').fill('Acceptance zone');
  await page.getByRole('radio', { name: 'أزرق' }).click();
  await page.getByRole('button', { name: 'حفظ' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'بيانات المنطقة' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('application', { name: MAP })).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
  await expect(page.getByRole('cell', { name, exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'اختبار نقطة' }).click();
  expect(await testPointMatchesApi(page, 225, 360)).toMatchObject({ covered: true, zone: { name: { ar: name } } });
  expect((await testPointMatchesApi(page, 40, 40)).covered).toBe(false);
  await page.getByRole('button', { name: 'إنهاء الاختبار' }).click();

  // Clean up through the UI, which also checks DELETE. #908: exactly one zone by this name (two = a double create),
  // the DELETE's own answer, and the API's list printed if the row comes back after the reload.
  await expect(page.getByRole('cell', { name, exact: true })).toHaveCount(1);
  await page.getByRole('button', { name: `تعديل ${name}` }).click();
  await page.getByRole('button', { name: 'حذف المنطقة' }).click();
  const deleted = page.waitForResponse((r) => r.request().method() === 'DELETE' && /\/api\/coverage\/zones\/[^/]+$/.test(r.url()));
  await page.getByRole('dialog').getByRole('button', { name: 'حذف' }).click();
  const answer = await deleted;
  console.log(`[#908] DELETE ${answer.url().split('/').at(-1)} → ${answer.status()}`);
  expect(answer.ok()).toBe(true);
  await expect(page.getByRole('cell', { name, exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('cell', { name: 'وسط وشمال الرياض', exact: true })).toBeVisible();
  if (await page.getByRole('cell', { name, exact: true }).count()) {
    const list = (await page.evaluate(async () => (await fetch('/api/coverage/zones')).json())) as { id: string; name: { ar: string } }[];
    console.log(`[#908] after the reload: ${JSON.stringify(list.map((z) => [z.id, z.name.ar]))}`);
  }
  await expect(page.getByRole('cell', { name, exact: true })).toHaveCount(0);
});
