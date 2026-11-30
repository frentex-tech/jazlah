import { expect, test } from '@playwright/test';
import { signInAs } from './helpers';

interface TestStream extends EventTarget {
  closed: boolean;
}

declare global {
  interface Window {
    orderTestStreams: TestStream[];
  }
}

test('detail closes unavailable streams and uses bounded polling until unmounted', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  // Use browser fetch like the other order tests: mock display cookies contain Unicode.
  await page.goto('/login/vendor.jpg');
  const data = await page.evaluate(async () => {
    const response = await fetch('/api/admin/orders');
    if (!response.ok) throw new Error(`Order setup returned ${response.status}`);
    return await response.json() as { items: { id: string; number: string }[] };
  });
  const order = data.items[0];
  expect(order).toBeDefined();
  await page.addInitScript(() => {
    window.orderTestStreams = [];
    class ControlledStream extends EventTarget {
      closed = false;
      constructor() {
        super();
        window.orderTestStreams.push(this);
      }
      close() { this.closed = true; }
    }
    window.EventSource = ControlledStream as unknown as typeof EventSource;
  });
  await page.clock.install();
  let reads = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === `/api/admin/orders/${order.id}`) reads++;
  });
  await page.goto(`/en/admin/orders/${order.id}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(order.number);
  await expect.poll(() => page.evaluate(() => window.orderTestStreams.length)).toBe(1);
  await page.evaluate(() => window.orderTestStreams[0].dispatchEvent(new Event('realtime-down')));
  // The successful HTTP fallback permits one credential-renewal retry.
  await expect.poll(() => page.evaluate(() => window.orderTestStreams.length)).toBe(2);
  await page.evaluate(() => window.orderTestStreams[1].dispatchEvent(new Event('realtime-down')));
  await expect.poll(() => page.evaluate(() => window.orderTestStreams.every((stream) => stream.closed))).toBe(true);
  const before = reads;
  await page.clock.runFor(15_100);
  await expect.poll(() => reads).toBeGreaterThan(before);
  expect(await page.evaluate(() => window.orderTestStreams.length)).toBe(2);
  await page.getByRole('link', { name: 'Orders', exact: true }).first().click();
  await expect(page).toHaveURL(/\/en\/admin\/orders$/);
  const after = reads;
  await page.clock.runFor(30_100);
  expect(reads).toBe(after);
});
