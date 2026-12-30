import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { follow, getJson, signInAs } from './helpers';

// #151 FED-DSH-1, the four screens with no Figma frame: «طلبات البائعين» + review (moderation.md §5.2), «المستخدمون
// الموقوفون» (§5.5), «أنواع الأعلاف» and the «سوق الأعلاف» settings tab (feed.md §1, §3.1, §4.7, §6), written from the
// contracts. The mock seeds the contract's application (سلطان القحطاني / مؤسسة الواحة للأعلاف, pending, CR 1010123456,
// a CR image), the first contract's one kept for its id (مؤسسة وادي الخير للأعلاف, pending, no CR, no image), one more pending
// (مزارع الريف للأعلاف), an approved (مزارع النخيل للأعلاف) and a rejected one (محل البركة للأعلاف); banned users
// with and without a report; the 5 seeded types plus a hidden one; the §6 defaults. One mock store for the run: each
// mutating test owns its record and acts only while the action is offered, so a retry checks the state its first try
// left. The `feed` flag is set per test and turned off after each.

// UI text the contracts don't fix. Align these with the screens if they differ.
const UI = {
  nav: 'سوق الأعلاف',
  feedTabs: 'صفحات سوق الأعلاف',
  sellersTitle: 'طلبات البائعين',
  sellersSearch: 'ابحث باسم المتقدم أو الجوال أو النشاط',
  sellersTabs: 'حالة الطلب',
  noCr: 'غير مضاف',
  document: 'صورة السجل التجاري',
  noDocument: 'لم يرفع المتقدم صورة السجل',
  noMatch: 'لا توجد طلبات مطابقة',
  decision: 'القرار',
  approve: 'قبول البائع',
  reject: 'رفض الطلب',
  codeRequired: 'اختر سبب الرفض',
  noteLabel: 'ملاحظة للمتقدّم',
  noteRequired: 'اكتب ملاحظة عند اختيار «سبب آخر»',
  bannedTitle: 'المستخدمون الموقوفون',
  bannedSearch: 'ابحث بالاسم أو الجوال',
  openReport: 'فتح البلاغ',
  unban: 'رفع الإيقاف',
  unbanned: 'رُفع الإيقاف عن',
  typesTitle: 'أنواع الأعلاف',
  addType: 'إضافة نوع',
  code: 'الرمز',
  nameAr: 'الاسم بالعربية',
  nameEn: 'الاسم بالإنجليزية',
  order: 'الترتيب',
  save: 'حفظ',
  hidden: 'مخفي',
  visible: 'ظاهر',
  codeTaken: 'هذا الرمز مستخدم لنوع آخر.', // the page's text while the mock sends no API message
  settingsTabs: 'صفحات الإعدادات',
  settingsTab: 'سوق الأعلاف',
  settingsTitle: 'إعدادات سوق الأعلاف',
  listingDays: 'مدة الإعلان بالأيام',
  expiringSoonHours: 'تنبيه قرب الانتهاء قبل (ساعة)',
  buyRequestDays: 'أقصى مدة لطلب الشراء بالأيام',
  maxActiveListings: 'أقصى عدد إعلانات نشطة للبائع',
  saved: 'حُفظت إعدادات سوق الأعلاف',
  notFound: 'الصفحة غير موجودة',
  denied: 'ليست لديك صلاحية لطلبات البائعين',
} as const;
// §3.5 and the status labels, exactly.
const STATUS = { pending: 'بانتظار المراجعة', approved: 'مقبول', rejected: 'مرفوض' };
const TAB = { pending: 'بانتظار المراجعة', approved: 'مقبول', rejected: 'مرفوض' };
const OTHER = 'سبب آخر';
const ADMIN = 'عبدالرحمن';
const ISO = /\d{4}-\d{2}-\d{2}/;
// The contract's ids.
const APPLICATION = '1b2c3d4e-5f60-4718-8293-a4b5c6d7e8f9';
const BAN = { id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', name: 'مؤسسة السهل للأعلاف', reason: 'احتيال متكرر', reportId: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f' };
// A seeded ban without a report (the mock's).
const KHALED = { id: 'e1000000-0000-4000-8000-000000000009', name: 'خالد المطيري', reason: 'نشر طلبات مكررة ومضللة' };
const SEEDED = [['alfalfa', 'برسيم', 'Alfalfa'], ['barley', 'شعير', 'Barley'], ['concentrate', 'علف مركز', 'Concentrate feed'], ['straw', 'تبن', 'Straw'], ['corn', 'ذرة', 'Corn']];

type Application = { id: string; status: keyof typeof STATUS; applicant: { name: string } };
type BanState = { id: string; name: string; feedBanned: boolean; feedBannedAt: string | null; feedBanReason: string | null; bannedBy: { name: string } | null; reportId: string | null };
type FeedType = { id: string; code: string; sortOrder: number; isHidden: boolean; activeListingsCount: number };

async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ feed: v }) })).ok, on);
}
const post = (page: Page, url: string, body: unknown = {}) =>
  page.evaluate(async ({ url, body }) => {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: res.status, code: ((await res.json().catch(() => null)) as { code?: string } | null)?.code };
  }, { url, body });
const limited = (context: BrowserContext) =>
  context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);
const nav = (page: Page, name = 'القائمة الرئيسية') => page.getByRole('navigation', { name }).first();
const table = (page: Page) => page.getByRole('table').first();
const rowOf = (page: Page, text: string) => table(page).getByRole('row').filter({ hasText: text });
const dataRows = (page: Page) => table(page).getByRole('row').filter({ has: page.getByRole('cell') });
/** A type's row by its exact code («straw» is also in «wheat-straw»). */
const typeRow = (page: Page, code: string) => table(page).getByRole('row').filter({ has: page.getByText(code, { exact: true }) });
/** The type codes in table order. */
const typeCodes = async (page: Page) => (await table(page).locator('bdi').allInnerTexts()).filter((t) => /^[a-z0-9-]+$/.test(t));
const card = (page: Page, title: string) => page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: title }) });
// A status tab, with or without its count (P4U-8).
const tab = (page: Page, label: string) => page.getByRole('tablist', { name: UI.sellersTabs }).getByRole('tab', { name: new RegExp(`^${label}( \\(\\d+\\))?$`) });
const applicationOf = async (page: Page, name: string) =>
  (await getJson<{ items: Application[] }>(page, `/api/admin/feed/seller-applications?q=${encodeURIComponent(name)}`)).items.find((a) => a.applicant.name === name)!;

/** The list from the feed tabs, the application's tab, then its «مراجعة» link (never a bare row click). */
async function openApplication(page: Page, name: string) {
  const a = await applicationOf(page, name);
  await page.goto('/admin/feed');
  await follow(page, nav(page, UI.feedTabs).getByRole('link', { name: UI.sellersTitle }), /\/admin\/feed\/sellers$/);
  await tab(page, TAB[a.status]).click();
  await page.getByRole('searchbox', { name: UI.sellersSearch }).fill(name);
  await follow(page, rowOf(page, name).getByRole('link', { name: `مراجعة طلب ${name}` }), /\/admin\/feed\/sellers\/.+/);
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  return a;
}

test.afterEach(async ({ page, context }) => {
  await context.clearCookies();
  await signInAs(context, ['admin']);
  expect(await flag(page, false)).toBe(true);
});

test('seller applications: pending by default, the three tabs, search with its empty state', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/feed');
  await follow(page, nav(page, UI.feedTabs).getByRole('link', { name: UI.sellersTitle }), /\/admin\/feed\/sellers$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.sellersTitle })).toBeVisible();
  await expect(page.getByText('سوق الأعلاف / طلبات البائعين')).toBeVisible();
  await expect(tab(page, TAB.pending)).toHaveAttribute('aria-selected', 'true');

  for (const s of ['pending', 'approved', 'rejected'] as const) {
    await tab(page, TAB[s]).click();
    await expect(tab(page, TAB[s])).toHaveAttribute('aria-selected', 'true');
    const rows = dataRows(page);
    // Seeded: النخيل approved, البركة rejected; pending may be empty once the decision tests ran.
    const shown = rows.filter({ hasText: STATUS[s] }).first();
    await expect(s === 'pending' ? shown.or(page.getByRole('status').filter({ hasText: 'لا توجد طلبات بانتظار المراجعة' })) : shown).toBeVisible();
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    for (const text of await rows.allInnerTexts()) {
      expect(text).toContain(STATUS[s]);
      expect(text).not.toMatch(ISO);
    }
  }
  await expect(rowOf(page, 'محل البركة للأعلاف')).toContainText('4030111222');

  await tab(page, TAB.approved).click();
  const search = page.getByRole('searchbox', { name: UI.sellersSearch });
  await search.fill('النخيل');
  await expect(dataRows(page)).toHaveCount(1);
  await expect(rowOf(page, 'مزارع النخيل للأعلاف')).toContainText(STATUS.approved);
  await search.fill('لا يوجد متقدم بهذا الاسم');
  await expect(page.getByText(UI.noMatch)).toBeVisible();
  await page.getByRole('button', { name: 'مسح التصفية' }).click();
  await expect(search).toHaveValue('');
  await expect(rowOf(page, 'مزارع النخيل للأعلاف')).toBeVisible();
});

test('approve the contract application: «مقبول», decided by عبدالرحمن, no actions, a repeat answers 409', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await openApplication(page, 'مؤسسة وادي الخير للأعلاف');
  await expect(page.getByRole('main')).toContainText(UI.noCr); // crNumber null
  await expect(page.getByRole('main')).toContainText('الخرج');
  await expect(page.getByRole('main')).toContainText(UI.noDocument); // document null
  await expect(page.getByRole('img', { name: UI.document })).toHaveCount(0);

  const approve = card(page, UI.decision).getByRole('button', { name: UI.approve });
  if (await approve.count()) {
    await expect(card(page, UI.decision)).toContainText(STATUS.pending);
    await approve.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: UI.approve }).click();
    await expect(dialog).toBeHidden();
  }
  for (const pass of ['answer', 'reload']) {
    if (pass === 'reload') await page.reload();
    const d = card(page, UI.decision);
    await expect(d).toContainText(STATUS.approved);
    await expect(d).toContainText(ADMIN);
    expect(await d.innerText()).not.toMatch(ISO);
    await expect(d.getByRole('button')).toHaveCount(0); // allowedActions []
  }
  expect(await post(page, `/api/admin/feed/seller-applications/${APPLICATION}/approve`)).toEqual({ status: 409, code: 'SELLER_APPLICATION_NOT_PENDING' });
});

test('the contract application: CR number, city, feed types and the CR image (signed URL, opens full size)', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await openApplication(page, 'سلطان القحطاني');
  const m = page.getByRole('main');
  await expect(m).toContainText('مؤسسة الواحة للأعلاف');
  await expect(m).toContainText('1010123456');
  await expect(m).toContainText('الخرج');
  await expect(m).toContainText('برسيم');
  const img = m.getByRole('img', { name: UI.document });
  await expect(img).toHaveAttribute('src', /^\/login\/admin\.jpg\?document=.+X-Amz-Expires=/); // the mock's own-origin placeholder (E-1)
  await expect(img).toHaveAttribute('alt', UI.document);
  const link = img.locator('xpath=ancestor::a[1]');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('href', /^\/login\/admin\.jpg\?document=/);
  await expect(m).not.toContainText(UI.noDocument);
});

test('reject: a reason is required, «سبب آخر» needs a note, then «مرفوض» with the label and the note', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  const name = 'تركي العنزي'; // applicant of «مزارع الريف للأعلاف»
  await openApplication(page, name);
  const note = 'الاسم التجاري لا يطابق السجل';

  const reject = card(page, UI.decision).getByRole('button', { name: UI.reject });
  if (await reject.count()) {
    await reject.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: UI.reject }).click();
    await expect(dialog.getByText(UI.codeRequired)).toBeVisible();
    await dialog.getByRole('button', { name: OTHER }).click();
    await dialog.getByRole('button', { name: UI.reject }).click();
    await expect(dialog.getByLabel(UI.noteLabel)).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByText(UI.noteRequired)).toBeVisible();
    await dialog.getByLabel(UI.noteLabel).fill(note);
    await dialog.getByRole('button', { name: UI.reject }).click();
    await expect(dialog).toBeHidden();
  }
  for (const pass of ['answer', 'reload']) {
    if (pass === 'reload') await page.reload();
    const d = card(page, UI.decision);
    await expect(d).toContainText(STATUS.rejected);
    await expect(d).toContainText(OTHER);
    await expect(d).toContainText(note);
    await expect(d).toContainText(ADMIN);
    await expect(d.getByRole('button')).toHaveCount(0);
  }
  const a = await applicationOf(page, name);
  expect(await post(page, `/api/admin/feed/seller-applications/${a.id}/approve`)).toEqual({ status: 409, code: 'SELLER_APPLICATION_NOT_PENDING' });
});

test('P4U-1: at 1024 the banned table scrolls inside its card, and the last column\'s «رفع الإيقاف» can be reached and used', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto('/admin/feed/banned');
  const fahad = rowOf(page, 'فهد الدوسري');
  const unban = fahad.getByRole('button', { name: new RegExp(UI.unban) });
  // The table is wider than its card here: it scrolls sideways, the page does not.
  const scroller = table(page).locator('xpath=..');
  expect(await scroller.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await unban.scrollIntoViewIfNeeded();
  await expect(unban).toBeInViewport();
  const [b, card] = [await unban.boundingBox(), await scroller.boundingBox()];
  expect(b!.x >= card!.x && b!.x + b!.width <= card!.x + card!.width).toBe(true); // inside the card, not clipped
  await unban.click();
  await expect(page.getByRole('dialog')).toContainText('فهد الدوسري');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('banned users: ban rows with and without a report, the report link, «رفع الإيقاف» with a confirm takes the row out', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  // Seeded bans: فهد الدوسري from report #2030, خالد المطيري without a report. The §5.5 example (مؤسسة السهل from
  // #2041) is made by the reports spec, which runs after this one and must find #2041 open: checked only when present.
  // خالد is the one lifted here (no live reports, so banning him again for a retry cascades nothing).
  const khaledId = KHALED.id;
  if (!(await getJson<BanState>(page, `/api/admin/feed/users/${khaledId}/ban`)).feedBanned) {
    expect((await post(page, `/api/admin/feed/users/${khaledId}/ban`, { reason: KHALED.reason })).status).toBe(200);
  }
  const khaled = await getJson<BanState>(page, `/api/admin/feed/users/${khaledId}/ban`);

  await page.goto('/admin/feed');
  await follow(page, nav(page, UI.feedTabs).getByRole('link', { name: 'الموقوفون' }), /\/admin\/feed\/banned$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.bannedTitle })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'بائع أعلاف' })).toBeVisible();

  const fahad = rowOf(page, 'فهد الدوسري');
  await expect(fahad).toContainText('احتيال في أكثر من محادثة');
  await expect(fahad).toContainText(ADMIN);
  await expect(fahad).toContainText('+966 50 000 0005');
  await expect(fahad).toContainText('1 ديسمبر 2026');
  expect(await fahad.innerText()).not.toMatch(ISO);
  await expect(fahad.getByRole('link', { name: new RegExp(UI.openReport) })).toHaveAttribute('href', /\/admin\/feed\/reports\/c1000000-0000-4000-8000-000000002030$/);

  const sahl = await getJson<BanState>(page, `/api/admin/feed/users/${BAN.id}/ban`);
  if (sahl.feedBanned && sahl.reportId === BAN.reportId) {
    const row = rowOf(page, BAN.name);
    await expect(row).toContainText(ADMIN);
    await expect(row.getByRole('link', { name: new RegExp(UI.openReport) })).toHaveAttribute('href', new RegExp(`/admin/feed/reports/${BAN.reportId}$`));
  }

  const row = rowOf(page, KHALED.name);
  await expect(row).toContainText(khaled.feedBanReason!);
  await expect(row.getByRole('link')).toHaveCount(0); // no report
  await expect(row).toContainText('بدون بلاغ');

  await page.getByRole('searchbox', { name: UI.bannedSearch }).fill('المطيري');
  await expect(dataRows(page)).toHaveCount(1);
  await row.getByRole('button', { name: new RegExp(UI.unban) }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(KHALED.name);
  await dialog.getByRole('button', { name: UI.unban }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(`${UI.unbanned} ${KHALED.name}`)).toBeVisible();
  await expect(page.getByText('لا يوجد مستخدمون مطابقون')).toBeVisible(); // the row left the list
  await page.reload();
  await expect(page.getByRole('searchbox', { name: UI.bannedSearch })).toHaveValue('المطيري'); // the search is in the URL (P4U-2)
  await expect(page.getByText('لا يوجد مستخدمون مطابقون')).toBeVisible();
  await page.goto('/admin/feed/banned');
  await expect(rowOf(page, 'فهد الدوسري')).toBeVisible();
  await expect(rowOf(page, KHALED.name)).toHaveCount(0);
  expect((await getJson<BanState>(page, `/api/admin/feed/users/${khaledId}/ban`)).feedBanned).toBe(false);
});

test('feed off: «سوق الأعلاف» opens the types with no tabs; the moderation pages are not found', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin');
  await follow(page, nav(page).getByRole('link', { name: UI.nav }), /\/admin\/feed\/types$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.typesTitle })).toBeVisible();
  await expect(page.getByRole('navigation', { name: UI.feedTabs })).toHaveCount(0);
  for (const [code, ar] of SEEDED) await expect(typeRow(page, code)).toContainText(ar);

  for (const path of ['/admin/feed/sellers', `/admin/feed/sellers/${APPLICATION}`, '/admin/feed/banned']) {
    await page.goto(path);
    await expect(page.getByText(UI.notFound)).toBeVisible();
    await expect(page.getByText(UI.sellersTitle)).toHaveCount(0);
  }
  expect(await post(page, `/api/admin/feed/seller-applications/${APPLICATION}/approve`)).toEqual({ status: 404, code: 'FEATURE_DISABLED' });
});

test('feed types: the seeded five in order, add with code checks, duplicate code, rename and reorder, hide and show', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/feed');
  await follow(page, nav(page, UI.feedTabs).getByRole('link', { name: UI.typesTitle }), /\/admin\/feed\/types$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.typesTitle })).toBeVisible();
  for (const [i, [code, ar, en]] of SEEDED.entries()) {
    const r = typeRow(page, code);
    await expect(r).toContainText(ar);
    await expect(r).toContainText(en);
    await expect(r).toContainText(String(i + 1));
  }
  expect((await typeCodes(page)).filter((c) => SEEDED.some(([s]) => s === c))).toEqual(SEEDED.map(([c]) => c)); // by sortOrder

  // Add «تبن قمح» (feed.md §4.7's example); a bad code first.
  const types = await getJson<{ items: FeedType[] }>(page, '/api/admin/feed/types');
  const dialog = page.getByRole('dialog');
  if (!types.items.some((x) => x.code === 'wheat-straw')) {
    await page.getByRole('button', { name: UI.addType }).click();
    await dialog.getByLabel(UI.code).fill('Wheat Straw');
    await dialog.getByLabel(UI.nameAr).fill('تبن قمح');
    await dialog.getByLabel(UI.nameEn).fill('Wheat straw');
    await dialog.getByLabel(UI.order).fill('7');
    await dialog.getByRole('button', { name: UI.save }).click();
    await expect(dialog.getByLabel(UI.code)).toHaveAttribute('aria-invalid', 'true');
    await dialog.getByLabel(UI.code).fill('wheat-straw');
    await dialog.getByRole('button', { name: UI.save }).click();
    await expect(dialog).toBeHidden();
  }
  await expect(typeRow(page, 'wheat-straw')).toContainText(UI.visible);

  // The same code again: FEED_TYPE_CODE_TAKEN lands on the code field.
  await page.getByRole('button', { name: UI.addType }).click();
  await dialog.getByLabel(UI.code).fill('wheat-straw');
  await dialog.getByLabel(UI.nameAr).fill('تبن قمح');
  await dialog.getByLabel(UI.nameEn).fill('Wheat straw');
  await dialog.getByRole('button', { name: UI.save }).click();
  await expect(dialog.getByLabel(UI.code)).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog.getByText(UI.codeTaken)).toBeVisible();
  await dialog.getByRole('button', { name: 'إلغاء' }).click();

  // Rename and reorder; the code can't be edited.
  await typeRow(page, 'wheat-straw').getByRole('button', { name: /^تعديل/ }).click();
  await expect(dialog.getByLabel(UI.code)).toBeDisabled();
  await dialog.getByLabel(UI.nameAr).fill('تبن القمح');
  await dialog.getByLabel(UI.order).fill('1000');
  await dialog.getByRole('button', { name: UI.save }).click();
  await expect(dialog.getByLabel(UI.order)).toHaveAttribute('aria-invalid', 'true'); // 0–999
  await dialog.getByLabel(UI.order).fill('8');
  await dialog.getByRole('button', { name: UI.save }).click();
  await expect(dialog).toBeHidden();
  for (const pass of ['answer', 'reload']) {
    if (pass === 'reload') await page.reload();
    await expect(typeRow(page, 'wheat-straw')).toContainText('تبن القمح');
    await expect(typeRow(page, 'wheat-straw')).toContainText('8');
    expect((await typeCodes(page)).at(-1)).toBe('wheat-straw'); // after «mixed» (6)
  }

  // Hide «برسيم»: the badge, the same active listings count; then show it again.
  const before = (await getJson<{ items: FeedType[] }>(page, '/api/admin/feed/types')).items.find((x) => x.code === 'alfalfa')!;
  const alfalfa = typeRow(page, 'alfalfa');
  if (before.isHidden) await alfalfa.getByRole('button', { name: /^إظهار/ }).click();
  await expect(alfalfa).toContainText(UI.visible);
  await alfalfa.getByRole('button', { name: /^إخفاء/ }).click();
  await expect(alfalfa).toContainText(UI.hidden);
  await expect(alfalfa).toContainText(String(before.activeListingsCount));
  await page.reload();
  await expect(typeRow(page, 'alfalfa')).toContainText(UI.hidden);
  await typeRow(page, 'alfalfa').getByRole('button', { name: /^إظهار/ }).click();
  await expect(typeRow(page, 'alfalfa')).toContainText(UI.visible);
  // The seeded hidden type shows its badge.
  await expect(typeRow(page, 'mixed')).toContainText(UI.hidden);
});

test('feed settings with the flag off: the defaults, range and cross-check errors, a saved value persists', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/settings/operations');
  await follow(page, nav(page, UI.settingsTabs).getByRole('link', { name: UI.settingsTab }), /\/admin\/settings\/feed$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.settingsTitle })).toBeVisible();
  const field = (l: string) => page.getByLabel(l);
  const save = () => page.getByRole('button', { name: UI.save, exact: true }).click();
  // feed.md §6 defaults.
  await expect(field(UI.listingDays)).toHaveValue('30');
  await expect(field(UI.expiringSoonHours)).toHaveValue('48');
  await expect(field(UI.buyRequestDays)).toHaveValue('14');
  await expect(field(UI.maxActiveListings)).toHaveValue('20');

  await field(UI.listingDays).fill('91'); // 7–90
  await save();
  await expect(field(UI.listingDays)).toHaveAttribute('aria-invalid', 'true');

  // expiringSoonHours < listingDays × 24: 7 days are 168 hours.
  await field(UI.listingDays).fill('7');
  await field(UI.expiringSoonHours).fill('168');
  await save();
  await expect(field(UI.expiringSoonHours)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('(168 ساعة)')).toBeVisible();
  await page.reload();
  await expect(field(UI.listingDays)).toHaveValue('30');

  await field(UI.buyRequestDays).fill('21');
  await save();
  await expect(page.getByText(UI.saved)).toBeVisible();
  await page.reload();
  await expect(field(UI.buyRequestDays)).toHaveValue('21');
  // Back to the default for the rest of the run.
  await field(UI.buyRequestDays).fill('14');
  await save();
  await expect(page.getByText(UI.saved)).toBeVisible();
  await page.reload();
  await expect(field(UI.buyRequestDays)).toHaveValue('14');
});

test('an admin without the feed area gets the denied state on the seller applications', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await limited(context);
  await page.goto('/admin/feed/sellers');
  await expect(page.getByText(UI.denied)).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
});

test('English: the seller applications, the types and the settings in English', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/en/admin/feed/sellers');
  await expect(page.getByRole('heading', { level: 1, name: 'Seller applications' })).toBeVisible();
  // The tabs gain their counts once those load (P4U-8): «Approved (3)».
  await expect(page.getByRole('tab', { name: /^Pending review( \(\d+\))?$/ })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: /^Approved( \(\d+\))?$/ }).click();
  await expect(rowOf(page, 'مزارع النخيل للأعلاف')).toContainText('Approved');
  for (const ar of Object.values(STATUS)) await expect(table(page).getByText(ar, { exact: true })).toHaveCount(0);

  await page.goto('/en/admin/feed/types');
  await expect(page.getByRole('heading', { level: 1, name: 'Feed types' })).toBeVisible();
  for (const [code, , en] of SEEDED) await expect(typeRow(page, code)).toContainText(en);
  await expect(typeRow(page, 'mixed')).toContainText('Hidden');

  await page.goto('/en/admin/settings/feed');
  await expect(page.getByRole('heading', { level: 1, name: 'Feed marketplace settings' })).toBeVisible();
  await expect(page.getByLabel('Listing life in days')).toHaveValue('30');
});

test('P4U-8: the status tabs carry the seller-application counts; the nav badge is open reports + pending applications', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/feed/sellers');
  const c = await getJson<{ pending: number; approved: number; rejected: number }>(page, '/api/admin/feed/seller-applications/counts');
  for (const s of ['pending', 'approved', 'rejected'] as const) await expect(tab(page, TAB[s])).toHaveText(`${TAB[s]} (${c[s]})`);
  await expect(nav(page, UI.feedTabs).getByRole('link', { name: `${UI.sellersTitle} (${c.pending})`, exact: true })).toBeVisible();
  const r = await getJson<Record<'conversation' | 'listing' | 'buy_request', { open: number }>>(page, '/api/admin/feed/reports/counts');
  const total = c.pending + r.conversation.open + r.listing.open + r.buy_request.open;
  await expect(nav(page).getByRole('link', { name: UI.nav })).toContainText(String(total));
});
