import { adminMe, clientSettings } from './fixtures';
import { expect, signInAs, test } from './stub';

// #620: a click on a row link right after the rows show used to be dropped by the router now and then (the link's
// viewport prefetch had just started). Row links are RowLink (no prefetch); one click must open the detail, every time.

const ENTRY = '40404040-4444-4444-8444-000000000001';

test('a row link opens its detail on the first click as soon as the rows show', async ({ context, page, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { staffRoles: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  api.on('get', '/v1/admin/me', 200, adminMe());
  api.on('get', '/v1/admin/staff', 200, { items: [], nextCursor: null });
  const entry = { id: ENTRY, number: 'A-9119', actor: null, action: 'payout_approved', entity: { type: 'payout', id: ENTRY, label: null }, ip: null, at: '2026-12-18T09:00:00.000Z' };
  api.on('get', '/v1/admin/audit-log', 200, { items: [entry], nextCursor: null });
  api.on('get', '/v1/admin/audit-log/{id}', 200, { ...entry, before: null, after: null });

  await page.goto('/admin/audit-log');
  await page.locator(`[role=table] a[href$="${ENTRY}"]`).click();
  await expect(page).toHaveURL(new RegExp(`/admin/audit-log/${ENTRY}$`), { timeout: 4_000 });
  await expect(page.getByText('لا توجد تفاصيل')).toBeVisible();
});
