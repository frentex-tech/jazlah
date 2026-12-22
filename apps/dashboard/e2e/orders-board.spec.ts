import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pickDate } from './pickers';

// VOP-DSH-1 (#109) on the mocks: the live board's lanes and day, the new-order alarm (the chime repeats until the order
// is opened or accepted) with its desktop notification, and the quick moves. The browser's audio and notifications are
// stubbed to count what the page plays and shows.

declare global {
  interface Window { __chimes: number; __notes: [string, string | undefined][] }
}

async function stubAlarm(context: BrowserContext) {
  await context.addInitScript(() => {
    window.__chimes = 0;
    window.__notes = [];
    const node = () => ({ connect: () => node(), start() {}, stop() {}, frequency: {}, gain: {} });
    window.AudioContext = class {
      currentTime = 0;
      destination = {};
      createOscillator() {
        window.__chimes++;
        return node();
      }
      createGain = node;
      resume = () => Promise.resolve();
      close = () => Promise.resolve();
    } as unknown as typeof AudioContext;
    window.Notification = class {
      static permission = 'granted';
      static requestPermission = () => Promise.resolve('granted');
      constructor(title: string, o?: NotificationOptions) {
        window.__notes.push([title, o?.body]);
      }
    } as unknown as typeof Notification;
  });
}

const tomorrow = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date(Date.now() + 86_400_000));
const lane = (page: Page, name: string) => page.getByRole('region', { name });
// Next's route announcer is an alert too: the board's is the one that names a new order.
const banner = (page: Page) => page.getByRole('alert').filter({ hasText: 'وصل طلب جديد' });
const chimes = (page: Page) => page.evaluate(() => window.__chimes);

async function place(context: BrowserContext, body: { customer?: string; method?: string }) {
  const tab = await context.newPage();
  await tab.goto('/login/vendor.jpg');
  const placed = await tab.evaluate(async (b) => (await (await fetch('/api/mock-orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).json()) as { id: string; number: string }, body);
  await tab.close();
  return placed;
}

test('a new order rings and notifies until it is accepted; then it waits for its slaughter time', async ({ page, context }) => {
  await stubAlarm(context);
  await signInAs(context, ['vendor']);
  await page.goto('/vendor/orders');
  await follow(page, page.getByRole('link', { name: 'لوحة مباشرة' }), /\/vendor\/orders\/board$/);
  await expect(page.getByRole('heading', { level: 1, name: 'الطلبات المباشرة' })).toBeVisible();
  await pickDate(page.getByLabel('التاريخ', { exact: true }), tomorrow());
  await expect(lane(page, 'جديدة').getByRole('article', { name: 'فتح الطلب JZ-261110-0483' })).toBeVisible();
  await expect(lane(page, 'قيد التجهيز').getByRole('article', { name: 'فتح الطلب JZ-261110-0482' })).toBeVisible();
  expect(await chimes(page)).toBe(0);

  const o = await place(context, { customer: 'طلب للوحة', method: 'cod' });
  await expect(banner(page)).toContainText(o.number);
  await expect.poll(() => page.evaluate(() => window.__notes)).toEqual([['طلب جديد في جزلة', `وصل الطلب \u2066${o.number}\u2069`]]);
  // It keeps ringing: the first chime, then one every 3 s.
  await expect.poll(() => chimes(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(6);

  const card = lane(page, 'جديدة').getByRole('article', { name: `فتح الطلب ${o.number}` });
  await card.getByRole('button', { name: 'قبول الطلب' }).click();
  await expect(page.getByRole('status').getByText('تم تحديث حالة الطلب إلى «جديد»').last()).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
  const stopped = await chimes(page);
  await page.waitForTimeout(3_500);
  expect(await chimes(page)).toBe(stopped); // acknowledged: silent
  // Accepted, it waits for its slaughter time (set on the order).
  await expect(card.getByRole('link', { name: 'تحديد وقت الذبح' })).toBeVisible();
});

test('admin board: «عرض الطلب» acknowledges and opens the order; a quick move; an empty day', async ({ page, context }) => {
  await stubAlarm(context);
  await signInAs(context, ['admin']);
  await page.goto('/admin/orders/board');
  await pickDate(page.getByLabel('التاريخ', { exact: true }), tomorrow());
  await expect(lane(page, 'قيد التجهيز').getByRole('article', { name: 'فتح الطلب JZ-261108-0476' })).toBeVisible(); // every store's

  const o = await place(context, { customer: 'طلب للمشرف', method: 'cod' });
  await banner(page).getByRole('button', { name: 'عرض الطلب' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `الطلب ${o.number}` })).toBeVisible();
  const stopped = await chimes(page);
  await page.waitForTimeout(3_500);
  expect(await chimes(page)).toBe(stopped);

  // A quick move on a placed order (the seeds stay as other specs read them).
  await page.goto('/admin/orders/board');
  await pickDate(page.getByLabel('التاريخ', { exact: true }), tomorrow());
  const card = lane(page, 'جديدة').getByRole('article', { name: `فتح الطلب ${o.number}` });
  await card.getByRole('button', { name: 'قبول الطلب' }).click();
  await expect(card.getByRole('link', { name: 'تحديد وقت الذبح' })).toBeVisible();

  await page.goto('/admin/orders/board');
  await pickDate(page.getByLabel('التاريخ', { exact: true }), '2027-03-01');
  await expect(page.getByText('لا طلبات لهذا اليوم')).toBeVisible();
});
