import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { everyRow, follow, getJson, signInAs } from './helpers';
import { pick } from './pickers';

// #151 FED-DSH-1 «إشراف الإعلانات» and «طلبات الشراء», written from docs/contracts/v11-part4/moderation.md §3.4, §3.5,
// §5.3, §5.5 (not from the code). The mock keeps the contract's ids: listing 6c1e… «برسيم حجازي درجة أولى» (120 bales
// at 38.00, 20 kg each), buy request b7c8… 5 tons of alfalfa by منصور الحربي, its title built «مطلوب 5 أطنان برسيم». Other seeds: «شعير مطحون للإبل» (active), «شعير بلدي نظيف» (paused, same seller
// «مزارع النخيل للأعلاف»). One mock store for the run: each mutating test owns its post and acts only while the action is
// still offered, so a retry finds the state its first try left and checks it the same way. `feed` is off after each test.

// §3.4 / §3.5, exactly.
const BADGE = { reported: 'مُبلّغ عنه', active: 'منشور', paused: 'موقوف', removed: 'محذوف', banned: 'حساب موقوف' } as const;
const REMOVAL = { other: 'سبب آخر', duplicate: 'إعلان مكرر' } as const;
// UI text the contract doesn't fix (Figma 53-FED-DES-1 copy where it has a frame). Align these with the screens if they differ.
const UI = {
  nav: 'سوق الأعلاف',
  title: 'إشراف الإعلانات',
  titleEn: 'Listings moderation',
  requestsTitle: 'طلبات الشراء',
  search: 'ابحث بعنوان الإعلان أو اسم البائع',
  status: 'حالة الإعلان',
  tabReported: 'مُبلّغ عنها',
  tabPublished: 'منشورة',
  tabRemoved: 'مرفوضة وموقوفة',
  tabReportedEn: 'Reported',
  reqTabReported: 'مُبلّغ عنها',
  reqTabOpen: 'منشورة',
  reqTabClosed: 'مغلقة ومنتهية',
  reqTabRemoved: 'محذوفة',
  clearAll: 'مسح الكل',
  review: /مراجعة/,
  remove: 'إزالة الإعلان',
  removeEn: 'Remove listing',
  removeRequest: 'إزالة الطلب',
  restore: 'استعادة الإعلان',
  restoreRequest: 'استعادة الطلب',
  note: 'ملاحظة للبائع',
  noteRequired: 'اكتب ملاحظة عند اختيار «سبب آخر»',
  ban: 'إيقاف البائع',
  banReason: 'سبب الإيقاف',
  banConfirm: 'إيقاف المستخدم',
  unban: 'رفع الإيقاف',
  admin: 'عبدالرحمن', // removedBy in the contract's JSON
  denied: 'ليست لديك صلاحية لإشراف الإعلانات',
  error: 'تعذّر تحميل الإعلانات',
  retry: 'إعادة المحاولة',
  emptyTitle: 'لا توجد إعلانات مطابقة',
  clearFilters: 'مسح التصفية',
  notFound: 'الصفحة غير موجودة', // existing convention (occasions)
} as const;
const ID = { listing: '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21', request: 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01' };
const REQUEST_TITLE = 'مطلوب 5 أطنان برسيم'; // «مطلوب {quantity} {unit} {type}», the unit in its Arabic plural
const ISO_DAY = /\d{4}-\d{2}-\d{2}/;

async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ feed: v }) })).ok, on);
}
const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();
const table = (page: Page) => page.getByRole('table').first();
const dataRows = (page: Page) => table(page).getByRole('row').filter({ has: page.getByRole('link') });

const row = (page: Page, text: string) => table(page).getByRole('row').filter({ hasText: text });
const main = (page: Page) => page.getByRole('main');
const limited = (context: BrowserContext) =>
  context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);

/** A list, a tab, then the post's «مراجعة» link (never a bare row click). */
async function open(page: Page, list: string, tab: string, title: string) {
  await page.goto(list);
  await page.getByRole('tab', { name: new RegExp(tab) }).click();
  // A retry after a removal finds the post in the last tab (removed) instead.
  // Wait for the tab's own rows: counting right after the click reads the previous tab's.
  const found = await row(page, title).waitFor({ timeout: 5_000 }).then(() => true, () => false);
  if (!found) await page.getByRole('tab').last().click();
  await follow(page, row(page, title).getByRole('link', { name: UI.review }), /\/admin\/feed\/(listings|buy-requests)\/.+/);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
}

test.afterEach(async ({ page, context }) => {
  await context.clearCookies();
  await signInAs(context, ['admin']);
  expect(await flag(page, false)).toBe(true);
});

test('flag off: the nav item opens the feed types, the listings and buy requests are not found', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, false)).toBe(true);
  await page.goto('/admin');
  await follow(page, nav(page).getByRole('link', { name: UI.nav }), /\/admin\/feed\/types$/);
  await page.goto('/admin/feed/listings');
  await expect(page.getByText(UI.notFound).first()).toBeVisible();
  await expect(page.getByText('برسيم حجازي درجة أولى')).toHaveCount(0);
  await page.goto(`/admin/feed/listings/${ID.listing}`);
  await expect(page.getByText(UI.notFound).first()).toBeVisible();
  await page.goto('/admin/feed/buy-requests');
  await expect(page.getByText(UI.notFound).first()).toBeVisible();

  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin');
  await follow(page, nav(page).getByRole('link', { name: UI.nav }), /\/admin\/feed\/listings$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.title })).toBeVisible();
});

test('the listings tabs carry the counts, reported rows come first with «مُبلّغ عنه», and the rows use the contract labels', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/feed/listings');
  await expect(page.getByRole('heading', { level: 1, name: UI.title })).toBeVisible();
  const counts = await getJson<{ reported: number; published: number; removedOrBanned: number }>(page, '/api/admin/feed/listings/counts');
  await expect(page.getByRole('tab', { name: `${UI.tabReported} (${counts.reported})` })).toBeVisible();
  await expect(page.getByRole('tab', { name: `${UI.tabPublished} (${counts.published})` })).toBeVisible();
  await expect(page.getByRole('tab', { name: `${UI.tabRemoved} (${counts.removedOrBanned})` })).toBeVisible();

  // «مُبلّغ عنها» is the first tab: every row has an open report, its badge before the status.
  await expect(page.getByRole('tab', { name: new RegExp(UI.tabReported) })).toHaveAttribute('aria-selected', 'true');
  await expect(dataRows(page).first()).toBeVisible();
  for (const t of await dataRows(page).allInnerTexts()) {
    expect(t).toContain(BADGE.reported);
    expect(t).not.toMatch(ISO_DAY);
  }

  await page.getByRole('tab', { name: new RegExp(UI.tabPublished) }).click();
  const r = row(page, 'شعير مطحون للإبل');
  await expect(r).toContainText('مزارع النخيل للأعلاف');
  await expect(r).toContainText('شعير');
  await expect(r).toContainText('92.00 ر.س للكيس'); // the price per unit
  await expect(r).toContainText('الرياض');
});

test('the contract listing: price per unit and per kg, quantities in units, unit weight, delivery, images, the seller card', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto(`/admin/feed/listings/${ID.listing}`);
  await expect(page.getByRole('heading', { level: 1, name: 'برسيم حجازي درجة أولى' })).toBeVisible();
  const m = main(page);
  await expect(m).toContainText('38.00 ر.س للبالة');
  await expect(m).toContainText('120 بالة');
  await expect(m).toContainText('10 بالات'); // minOrderQuantity
  await expect(m).toContainText('بالة 20 كجم');
  await expect(m).toContainText('1.90 ر.س للكجم');
  await expect(m).toContainText('داخل الخرج والرياض');
  await expect(m).toContainText('برسيم نظيف محصود هذا الأسبوع');
  await expect(m.locator('img[src="/login/vendor.jpg"]')).toHaveCount(1); // the mock's own-origin placeholder (E-1)
  await expect(m).toContainText('مؤسسة الواحة للأعلاف');
  await expect(m.locator('dl > div').filter({ hasText: 'عضو منذ' })).toHaveText(/^عضو منذ\s*مارس 2026$/); // sellerSince 2026-03-14: a plain label, the month alone
  await expect(m).toContainText('+966 50 123 4567');
  expect(await m.innerText()).not.toMatch(ISO_DAY);
});

test('search, the status filter with its chip, and «مسح الكل»', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/feed/listings');
  await page.getByRole('tab', { name: new RegExp(UI.tabPublished) }).click();

  await main(page).getByRole('searchbox', { name: UI.search }).fill('شعير مطحون');
  await expect(dataRows(page)).toHaveCount(1);
  await expect(row(page, 'شعير مطحون للإبل')).toBeVisible();
  await main(page).getByRole('searchbox', { name: UI.search }).fill('لا يوجد إعلان بهذا الاسم');
  await expect(page.getByText(UI.emptyTitle)).toBeVisible();
  await page.getByRole('button', { name: UI.clearFilters, exact: true }).click();
  await expect(main(page).getByRole('searchbox', { name: UI.search })).toHaveValue('');

  await pick(main(page).getByLabel(UI.status, { exact: true }), { label: BADGE.paused });
  await expect(page.getByText(`الحالة: ${BADGE.paused}`)).toBeVisible();
  await expect(row(page, 'شعير بلدي نظيف')).toBeVisible();
  await everyRow(dataRows(page), BADGE.paused);
  await page.getByRole('button', { name: UI.clearAll, exact: true }).click();
  await expect(page.getByText(`الحالة: ${BADGE.paused}`)).toHaveCount(0);
  await expect(row(page, 'شعير مطحون للإبل')).toBeVisible();
});

test('P4U-2: the tab, the search and the page stay in the URL, so Back from a post and a reload come back to them', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  // The mock has one page of listings: its first page offers a next one that starts at the second row. (In the page:
  // route.fetch can't replay the session cookies, whose phone mask isn't ASCII.)
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = async (input, init) => {
      const res = await original(input, init);
      const url = new URL(input instanceof Request ? input.url : String(input), location.href);
      if (!url.pathname.endsWith('/api/admin/feed/listings') || url.searchParams.has('cursor')) return res;
      const body = await res.clone().json();
      return new Response(JSON.stringify({ ...body, nextCursor: '1' }), { status: res.status, headers: res.headers });
    };
  });
  await page.goto('/admin/feed/listings');
  await page.getByRole('tab', { name: new RegExp(UI.tabPublished) }).click();
  await main(page).getByRole('searchbox', { name: UI.search }).fill('شعير');
  await expect(page).toHaveURL(/[?&]q=/);
  await expect(dataRows(page)).toHaveCount(2);
  await page.getByRole('button', { name: 'الصفحة التالية' }).click();
  await expect(page).toHaveURL(/[?&]cursor=1/);
  await expect(dataRows(page)).toHaveCount(1);
  const title = (await dataRows(page).first().getByRole('cell').first().innerText()).trim();
  const url = page.url();
  expect(new URL(url).searchParams.get('tab')).toBe('published');

  const check = async () => {
    await expect(page.getByRole('tab', { name: new RegExp(UI.tabPublished) })).toHaveAttribute('aria-selected', 'true');
    await expect(main(page).getByRole('searchbox', { name: UI.search })).toHaveValue('شعير');
    await expect(page.getByRole('button', { name: 'الصفحة السابقة' })).toBeEnabled();
    await expect(dataRows(page)).toHaveCount(1);
    await expect(dataRows(page).first()).toContainText(title);
  };
  await follow(page, dataRows(page).first().getByRole('link', { name: UI.review }), /\/admin\/feed\/listings\/.+/);
  await page.goBack();
  await expect(page).toHaveURL(url);
  await check();
  await page.reload();
  await check();

  // A new tab starts on page 1; defaults stay out of the URL, and a bad value falls back to its default.
  await page.getByRole('tab', { name: new RegExp(UI.tabReported) }).click();
  await expect(page).not.toHaveURL(/tab=|cursor=/);
  await page.goto('/admin/feed/listings?tab=nope&typeId=x&from=yesterday');
  await expect(page.getByRole('tab', { name: new RegExp(UI.tabReported) })).toHaveAttribute('aria-selected', 'true');
  await expect(dataRows(page).first()).toBeVisible();
});

test('remove a listing (a note is required with «سبب آخر»), then restore it', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await open(page, '/admin/feed/listings', UI.tabPublished, 'شعير مطحون للإبل');

  const remove = page.getByRole('button', { name: UI.remove });
  if (await remove.count()) {
    await remove.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('مزارع النخيل للأعلاف');
    await dialog.getByRole('button', { name: REMOVAL.other }).click();
    await dialog.getByRole('button', { name: UI.remove }).click();
    await expect(dialog.getByText(UI.noteRequired)).toBeVisible();
    await dialog.getByLabel(UI.note).fill('الصور لا تطابق المنتج');
    await dialog.getByRole('button', { name: UI.remove }).click();
    await expect(dialog).toBeHidden();
  }
  for (const pass of ['answer', 'reload']) {
    if (pass === 'reload') await page.reload();
    await expect(main(page).getByText(BADGE.removed).first()).toBeVisible();
    await expect(main(page)).toContainText(REMOVAL.other);
    await expect(main(page)).toContainText('الصور لا تطابق المنتج');
    await expect(main(page)).toContainText(UI.admin);
    await expect(page.getByRole('button', { name: UI.remove })).toHaveCount(0);
  }

  // P4U2-1/2: a decision on a post page reads the counts again, for the nav badge and the feed tabs.
  const recounts: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/api/admin/feed/reports/counts')) recounts.push(r.url()); });
  await page.getByRole('button', { name: UI.restore }).click();
  await page.getByRole('dialog').getByRole('button', { name: UI.restore }).click();
  await expect(main(page).getByText(BADGE.active).first()).toBeVisible();
  await expect.poll(() => recounts.length).toBeGreaterThanOrEqual(2);
  await expect(page.getByRole('button', { name: UI.remove })).toBeVisible();
  await expect(main(page)).not.toContainText('الصور لا تطابق المنتج');
});

test('ban the seller from a listing, then lift the ban', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await open(page, '/admin/feed/listings', UI.tabPublished, 'شعير بلدي نظيف');

  const ban = page.getByRole('button', { name: UI.ban });
  if (await ban.count()) {
    await ban.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: UI.banConfirm }).click(); // the reason is required
    await expect(dialog.getByLabel(UI.banReason)).toHaveAttribute('aria-invalid', 'true');
    await dialog.getByLabel(UI.banReason).fill('إعلانات مضللة متكررة');
    await dialog.getByRole('button', { name: UI.banConfirm }).click();
    await expect(dialog).toBeHidden();
  }
  await expect(main(page).getByText(BADGE.banned).first()).toBeVisible();
  const state = await getJson<{ feedBanned: boolean }>(page, `/api/admin/feed/users/${await sellerId(page)}/ban`);
  expect(state.feedBanned).toBe(true);

  await page.getByRole('button', { name: UI.unban }).click();
  await page.getByRole('dialog').getByRole('button', { name: UI.unban }).click();
  await expect(page.getByRole('button', { name: UI.ban })).toBeVisible();
  await expect(main(page).getByText(BADGE.banned)).toHaveCount(0);
});

/** The listing's seller id, from its GET. */
async function sellerId(page: Page) {
  const id = page.url().split('/').pop()!;
  return (await getJson<{ seller: { id: string } }>(page, `/api/admin/feed/listings/${id}`)).seller.id;
}

test('an admin without the feed area gets the denied state', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await limited(context);
  await page.goto('/admin/feed/listings');
  await expect(page.getByText(UI.denied)).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await expect(page.getByText('برسيم حجازي درجة أولى')).toHaveCount(0);
});

test('a failed list shows the error state, and «إعادة المحاولة» loads it', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.route(/\/api\/admin\/feed\/listings\?/, (r) => r.fulfill({ status: 500, json: { code: 'INTERNAL_ERROR' } }));
  await page.goto('/admin/feed/listings');
  await expect(page.getByText(UI.error)).toBeVisible();
  await page.unroute(/\/api\/admin\/feed\/listings\?/);
  await page.getByRole('button', { name: UI.retry }).click();
  await expect(dataRows(page).first()).toBeVisible();
});

test('buy requests: tabs with counts, the detail, remove and restore', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/feed/listings');
  await follow(page, page.getByRole('navigation', { name: 'صفحات سوق الأعلاف' }).getByRole('link', { name: UI.requestsTitle }), /\/admin\/feed\/buy-requests$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.requestsTitle })).toBeVisible();
  const n = await getJson<{ reported: number; open: number; closed: number; expired: number; removed: number }>(page, '/api/admin/feed/buy-requests/counts');
  await expect(page.getByRole('tab', { name: `${UI.reqTabReported} (${n.reported})` })).toBeVisible();
  await expect(page.getByRole('tab', { name: `${UI.reqTabClosed} (${n.closed + n.expired})` })).toBeVisible();
  await expect(page.getByRole('tab', { name: `${UI.reqTabRemoved} (${n.removed})` })).toBeVisible();

  await page.getByRole('tab', { name: new RegExp(UI.reqTabOpen) }).click();
  const r = row(page, REQUEST_TITLE);
  await expect(r).toContainText('منصور الحربي');
  await expect(r).toContainText('5 أطنان');
  await follow(page, r.getByRole('link', { name: UI.review }), new RegExp(`/admin/feed/buy-requests/${ID.request}$`));
  await expect(page.getByRole('heading', { level: 1, name: REQUEST_TITLE })).toBeVisible();
  await expect(main(page)).toContainText('برسيم حجازي نظيف، الاستلام من المزرعة'); // notes
  await expect(main(page)).toContainText('1,850.00 ر.س للطن'); // budget per unit
  await expect(main(page)).toContainText('3 ردود');
  await expect(main(page)).toContainText('+966 50 000 0002');

  const remove = page.getByRole('button', { name: UI.removeRequest });
  if (await remove.count()) {
    await remove.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: REMOVAL.duplicate }).click();
    await dialog.getByRole('button', { name: UI.removeRequest }).click();
    await expect(dialog).toBeHidden();
  }
  await expect(main(page).getByText(BADGE.removed).first()).toBeVisible();
  await expect(main(page)).toContainText(REMOVAL.duplicate);

  await page.getByRole('button', { name: UI.restoreRequest }).click();
  await page.getByRole('dialog').getByRole('button', { name: UI.restoreRequest }).click();
  await expect(main(page).getByText(BADGE.active).first()).toBeVisible();
  await expect(page.getByRole('button', { name: UI.removeRequest })).toBeVisible();
});

test('English: the listings page and the detail', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/en/admin/feed/listings');
  await expect(page.getByRole('heading', { level: 1, name: UI.titleEn })).toBeVisible();
  await expect(page.getByRole('tab', { name: new RegExp(UI.tabReportedEn) })).toBeVisible();
  await page.goto(`/en/admin/feed/listings/${ID.listing}`);
  await expect(page.getByRole('heading', { level: 1, name: 'برسيم حجازي درجة أولى' })).toBeVisible();
  await expect(main(page)).toContainText('SAR 38.00 per bale');
  await expect(main(page)).toContainText('120 bales');
  await expect(main(page)).toContainText('bale of 20 kg');
  await expect(main(page)).toContainText('SAR 1.90 per kg');
  await expect(main(page).locator('dl > div').filter({ hasText: 'Member since' })).toHaveText(/^Member since\s*March 2026$/);
  await expect(main(page)).toContainText('Alfalfa');
  await page.goto(`/en/admin/feed/buy-requests/${ID.request}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Wanted: 5 tons Alfalfa' })).toBeVisible();
  await expect(main(page)).toContainText('3 responses');
  expect(await main(page).innerText()).not.toMatch(ISO_DAY);
  for (const l of Object.values(BADGE)) await expect(main(page).getByText(l, { exact: true })).toHaveCount(0);
});

test('P4U2-4: a cursor the API did not write (a cut link) opens page 1 instead of the error', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/feed/listings?tab=published&cursor=garbage');
  await expect(dataRows(page).first()).toBeVisible();
  await expect(page.getByText(UI.error)).toHaveCount(0);
  await expect(page).not.toHaveURL(/cursor=/);
  await expect(page).toHaveURL(/tab=published/);
});

test('P4U2-5: in English at 1024 every feed tab, with its count, is in view', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/en/admin/feed/listings');
  const tabs = page.getByRole('navigation', { name: 'Feed marketplace pages' });
  await expect(tabs.getByRole('link', { name: /^Reports \(\d+\)$/ })).toBeVisible();
  const bar = (await tabs.boundingBox())!;
  for (const link of await tabs.getByRole('link').all()) {
    const b = (await link.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(bar.x - 1);
    expect(b.x + b.width).toBeLessThanOrEqual(bar.x + bar.width + 1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
