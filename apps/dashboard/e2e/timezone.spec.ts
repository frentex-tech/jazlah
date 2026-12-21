import { expect, test, type Page } from '@playwright/test';
import { signInAs } from './helpers';

// QA U-6: a browser outside Riyadh time (UTC+2 here) got React error #418 (hydration) on the order and complaint
// pages and the English products list. Every date renders in Asia/Riyadh on the server and in the browser alike.
test.use({ timezoneId: 'Africa/Cairo' });

const first = async (page: Page, url: string) => ((await page.evaluate(async (u) => (await fetch(u)).json(), url)) as { items: { id: string }[] }).items[0]!.id;
const complaints = (page: Page, on: boolean) =>
  page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ complaints: v }) })).ok, on);

test.afterEach(async ({ page }) => {
  await complaints(page, false);
});

test('pages with dates render without a hydration error outside Riyadh time', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && /hydrat|#418/i.test(m.text()) && errors.push(m.text()));
  await page.goto('/admin');
  expect(await complaints(page, true)).toBe(true);
  const order = await first(page, '/api/admin/orders');
  const complaint = await first(page, '/api/admin/complaints?status=pending');

  for (const url of [`/admin/orders/${order}`, `/admin/complaints/${complaint}`, '/en/admin/catalog']) {
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
  }
  expect(errors).toEqual([]);
});

test.describe('Berlin time (QA U-6)', () => {
  test.use({ timezoneId: 'Europe/Berlin' });
  const FLAGS = ['loyalty', 'campaigns', 'content', 'vendorStories'] as const;
  const flags = (page: Page, on: boolean) =>
    page.evaluate(async (b) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).ok, Object.fromEntries(FLAGS.map((f) => [f, on])));

  test('loyalty, customer, marketing, stories and order pages hydrate without an error', async ({ page, context }) => {
    await signInAs(context, ['admin']);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`${page.url()} ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && /hydrat|#418/i.test(m.text()) && errors.push(`${page.url()} ${m.text()}`));
    await page.goto('/admin');
    expect(await flags(page, true)).toBe(true);
    const order = await first(page, '/api/admin/orders');
    const customer = await first(page, '/api/admin/customers');
    for (const url of ['/admin/loyalty', `/admin/customers/${customer}`, `/admin/customers/${customer}/points`, '/admin/marketing/campaigns', '/admin/marketing/campaigns/new', '/admin/stories', `/admin/orders/${order}`, '/en/admin/stories']) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
    }
    await flags(page, false);
    expect(errors).toEqual([]);
  });
});
