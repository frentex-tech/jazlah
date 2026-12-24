import type { Page } from '@playwright/test';
import { clientSettings } from './fixtures';
import { error, expect, signInAs, test, type Stub } from './stub';

// A page load makes two panel calls at once: the side nav's (GET /kitchen/me, /vendor/profile) and the page's own. When
// the API refuses the account (ACCOUNT_DISABLED, VENDOR_SUSPENDED) the first one to land ends the session; the other then
// finds no session. Whichever lands first, the user must reach the sign-in page told why (lib/session.ts signedOutCookie).

/** Holds every panel API call matching `held` until the call matching `first` has answered. */
async function answerFirst(page: Page, first: RegExp, held: RegExp) {
  const done = page.waitForResponse((r) => first.test(new URL(r.url()).pathname));
  await page.route((url) => held.test(url.pathname), async (route) => {
    await done.catch(() => {});
    await route.continue().catch(() => {}); // the page may have left already
  });
}

const kitchenDisabled = (api: Stub) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { kitchens: true }));
  api.on('get', '/v1/kitchen/me', 403, error('ACCOUNT_DISABLED'));
  api.on('get', '/v1/kitchen/jobs', 403, error('ACCOUNT_DISABLED'));
  api.on('post', '/v1/public/auth/logout', 204, null);
};

test('kitchen: the side nav ends the disabled session first, the board still lands on «هذا الحساب موقوف»', async ({ page, context, api }) => {
  await signInAs(context, ['kitchen']);
  kitchenDisabled(api);
  await answerFirst(page, /^\/api\/kitchen\/me$/, /^\/api\/kitchen\/jobs$/);
  await page.goto('/kitchen');
  await expect(page).toHaveURL(/\/login\?panel=kitchen&next=%2Fkitchen&reason=disabled$/);
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveText('هذا الحساب موقوف. تواصل مع إدارة جزلة.');
  expect(api.callsTo('get', '/v1/kitchen/jobs')).toHaveLength(0); // the board's call found the session already gone
  expect((await context.cookies()).find((c) => c.name === 'jz_rt_kitchen')).toBeUndefined();
});

test('kitchen: the board ends the disabled session first, the later side nav call changes nothing', async ({ page, context, api }) => {
  await signInAs(context, ['kitchen']);
  kitchenDisabled(api);
  await answerFirst(page, /^\/api\/kitchen\/jobs$/, /^\/api\/kitchen\/me$/);
  await page.goto('/kitchen');
  await expect(page).toHaveURL(/\/login\?panel=kitchen&next=%2Fkitchen&reason=disabled$/);
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveText('هذا الحساب موقوف. تواصل مع إدارة جزلة.');
});

const vendorSuspended = (api: Stub) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/vendor/profile', 403, error('VENDOR_SUSPENDED'));
  api.on('get', '/v1/vendor/dashboard/overview', 403, error('VENDOR_SUSPENDED'));
  api.on('get', '/v1/vendor/orders', 403, error('VENDOR_SUSPENDED'));
  api.on('post', '/v1/public/auth/logout', 204, null);
};

test('vendor: the side nav ends the suspended session first, the home still lands on «تم إيقاف متجرك»', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  vendorSuspended(api);
  await answerFirst(page, /^\/api\/vendor\/profile$/, /^\/api\/vendor\/(dashboard|orders)/);
  await page.goto('/vendor');
  await expect(page).toHaveURL(/\/login\?panel=vendor&next=%2Fvendor&reason=suspended$/);
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveText('تم إيقاف متجرك. تواصل مع إدارة جزلة.');
  expect(api.callsTo('get', '/v1/vendor/dashboard/overview')).toHaveLength(0);
});

test('vendor: the home overview ends the suspended session first, its orders poll and the side nav keep the reason', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  vendorSuspended(api);
  await answerFirst(page, /^\/api\/vendor\/dashboard\/overview$/, /^\/api\/vendor\/(profile|orders)/);
  await page.goto('/vendor');
  await expect(page).toHaveURL(/\/login\?panel=vendor&next=%2Fvendor&reason=suspended$/);
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveText('تم إيقاف متجرك. تواصل مع إدارة جزلة.');
});
