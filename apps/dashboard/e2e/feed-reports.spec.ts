import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { everyRow, follow, getJson, signInAs } from './helpers';
import { pick } from './pickers';

// #151 FED-DSH-1, «بلاغات المحادثات» and «تفاصيل البلاغ», written from docs/contracts/v11-part4/moderation.md §3, §5.4
// (not from the code). The mock seeds the contract's #2041 (in_review conversation report, سلطان القحطاني about مؤسسة
// السهل للأعلاف, 2 earlier reports, the §5.4 transcript) and more: #2044 in_review, #2045/#2046 open conversation
// reports (#2046 about مؤسسة السهل too), #2047 an open listing report, #2048 an open buy-request report. One mock store
// for the run: each mutating test owns its report and acts only while the action is offered, so a retry checks the
// state its first try left. The flags are turned on per test and off again after each.

const UI = {
  tabs: 'صفحات سوق الأعلاف',
  reportsTab: 'البلاغات',
  title: 'بلاغات المحادثات',
  breadcrumb: 'سوق الأعلاف / البلاغات',
  search: 'ابحث برقم البلاغ أو اسم المستخدم',
  statusTabs: 'حالة البلاغ',
  reason: 'السبب',
  clear: 'مسح الكل',
  emptyTitle: 'لا توجد بلاغات مطابقة',
  emptyBody: 'لا توجد بلاغات بهذه المرشحات. جرّب مسحها.',
  emptyAction: 'مسح التصفية',
  deniedList: 'ليست لديك صلاحية لعرض البلاغات',
  deniedDetail: 'ليست لديك صلاحية لعرض المحادثة',
  deniedBody: 'محتوى المحادثات متاح لمشرفي المحتوى فقط.',
  transcript: 'نص المحادثة',
  audit: 'الرسائل ظاهرة لك لأن المحادثة مُبلَّغ عنها، ويُسجَّل هذا الاطلاع.', // Figma 53-FED-DES-1-admin.js:136
  chatOff: 'المحادثات متوقفة، لا يمكن عرض النص الآن.',
  summary: 'تفاصيل البلاغ',
  decision: 'القرار',
  target: 'المحتوى المُبلَّغ عنه',
  removeListing: 'إزالة الإعلان',
  removeRequest: 'إزالة الطلب',
  warn: 'تحذير المستخدم',
  ban: 'إيقاف المستخدم',
  dismiss: 'تجاهل البلاغ',
  close: 'إغلاق البلاغ',
  removed: 'الإعلان محذوف',
  banned: 'حساب موقوف',
  history: 'سجل الإجراءات',
  cascade: 'أُغلق تلقائيًا',
  system: 'النظام',
  warned: 'أُرسل التحذير',
  // §6 REPORT_ACTION_NOT_ALLOWED: the API's message.
  stale: 'هذا الإجراء غير متاح لهذا البلاغ',
  notFound: 'الصفحة غير موجودة',
} as const;
// §3.1 and §3.3, exactly.
const STATUS = { open: 'جديد', in_review: 'قيد المعالجة', closed: 'مغلق' };
const TAB = { open: 'جديدة', in_review: 'قيد المعالجة', closed: 'مغلقة' };
const REASON = { offensive_content: 'محتوى مخالف أو مسيء', fraud: 'احتيال أو سعر مضلل', harassment: 'إزعاج أو تحرش', other: 'سبب آخر' };
const ISO = /\d{4}-\d{2}-\d{2}T/;

type Counts = Record<'conversation' | 'listing' | 'buy_request', Record<'open' | 'in_review' | 'closed', number>>;
type Report = { id: string; number: number; status: string; allowedActions: string[] };

async function flags(page: Page, v: { feed?: boolean; chat?: boolean }) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (body) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).ok, v);
}
const limited = (context: BrowserContext) =>
  context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);
const table = (page: Page) => page.getByRole('table').first();
const rowOf = (page: Page, n: number) => table(page).getByRole('row').filter({ has: page.getByRole('link', { name: `فتح البلاغ #${n}` }) });
const dataRows = (page: Page) => table(page).getByRole('row').filter({ has: page.getByRole('link') });

const tab = (page: Page, label: string) => page.getByRole('tablist', { name: UI.statusTabs }).getByRole('tab', { name: new RegExp(`^${label}`) });
const card = (page: Page, title: string) => page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: title }) });
const reportOf = async (page: Page, n: number) => (await getJson<{ items: Report[] }>(page, `/api/admin/feed/reports?q=${n}`)).items.find((r) => r.number === n)!;
const detailOf = async (page: Page, n: number) => getJson<Report>(page, `/api/admin/feed/reports/${(await reportOf(page, n)).id}`);
const tabOf = (s: string) => (s === 'open' ? TAB.open : s === 'in_review' ? TAB.in_review : TAB.closed);

/** The list from the feed tabs, then the report's row link in its tab (never a bare row click). */
async function open(page: Page, n: number) {
  const { status } = await reportOf(page, n);
  await page.goto('/admin/feed');
  await follow(page, page.getByRole('navigation', { name: UI.tabs }).getByRole('link', { name: UI.reportsTab }), /\/admin\/feed\/reports$/);
  await tab(page, tabOf(status)).click();
  await page.getByRole('searchbox', { name: UI.search }).fill(String(n));
  await follow(page, rowOf(page, n).getByRole('link'), /\/admin\/feed\/reports\/.+/);
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(`${n}`) })).toBeVisible();
}
/** The decision buttons shown, in order. */
const decisions = (page: Page) => card(page, UI.decision).getByRole('button').allInnerTexts();

test.beforeEach(async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flags(page, { feed: true, chat: true })).toBe(true);
});
test.afterEach(async ({ page, context }) => {
  // A full admin again (a test may have swapped in the -limited token), so the reset itself can't be refused.
  await context.clearCookies();
  await signInAs(context, ['admin']);
  expect(await flags(page, { feed: false, chat: false })).toBe(true);
});

test('the list: conversation reports only, جديدة first, tab counts from reports/counts, contract labels, relative times', async ({ page }) => {
  await page.goto('/admin/feed');
  await follow(page, page.getByRole('navigation', { name: UI.tabs }).getByRole('link', { name: UI.reportsTab }), /\/admin\/feed\/reports$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.title })).toBeVisible();
  await expect(page.getByText(UI.breadcrumb)).toBeVisible();

  const counts = (await getJson<Counts>(page, '/api/admin/feed/reports/counts')).conversation;
  for (const k of ['open', 'in_review', 'closed'] as const) await expect(tab(page, TAB[k])).toHaveText(`${TAB[k]} (${counts[k]})`);
  await expect(tab(page, TAB.open)).toHaveAttribute('aria-selected', 'true');

  // #2046 (open, 12 minutes ago): «A مع B», the post, the reporter, «قبل 12 دقيقة», «جديد».
  const r = rowOf(page, 2046);
  await expect(r).toContainText(REASON.fraud);
  await expect(r).toContainText('سلطان القحطاني مع مؤسسة السهل للأعلاف');
  await expect(r).toContainText(/قبل \d+ دقيقة|قبل دقيقة/);
  await expect(r).toContainText(STATUS.open);
  expect(await r.innerText()).not.toMatch(ISO);
  // Listing and buy-request reports are not on this page.
  await expect(rowOf(page, 2047)).toHaveCount(0);
  await expect(rowOf(page, 2048)).toHaveCount(0);
  await everyRow(dataRows(page), STATUS.open);

  await tab(page, TAB.closed).click();
  await everyRow(dataRows(page), STATUS.closed);
  await tab(page, TAB.in_review).click();
  await everyRow(dataRows(page), STATUS.in_review);
});

test('search by number (with and without #) and by name; reason filter with chip and clear; the empty state', async ({ page }) => {
  await page.goto('/admin/feed/reports');
  const search = page.getByRole('searchbox', { name: UI.search });
  for (const q of ['2046', '#2046']) {
    await search.fill(q);
    await expect(dataRows(page)).toHaveCount(1);
    await expect(rowOf(page, 2046)).toBeVisible();
  }
  await search.fill('مؤسسة السهل');
  await expect(rowOf(page, 2046)).toBeVisible();
  await everyRow(dataRows(page), 'مؤسسة السهل');
  await search.fill('');

  await pick(page.getByRole('combobox', { name: UI.reason, exact: true }), { label: REASON.harassment });
  await expect(page.getByText(`${UI.reason}: ${REASON.harassment}`)).toBeVisible();
  await expect(dataRows(page).first()).toBeVisible();
  await everyRow(dataRows(page), REASON.harassment);
  await page.getByRole('button', { name: UI.clear, exact: true }).click();
  await expect(page.getByText(`${UI.reason}: ${REASON.harassment}`)).toHaveCount(0);
  await expect(rowOf(page, 2046)).toBeVisible();

  await search.fill('لا أحد بهذا الاسم');
  await expect(page.getByText(UI.emptyTitle)).toBeVisible();
  await expect(page.getByText(UI.emptyBody)).toBeVisible();
  await page.getByRole('button', { name: UI.emptyAction }).click();
  await expect(search).toHaveValue('');
  await expect(rowOf(page, 2046)).toBeVisible();
});

test('P4U-2: the status tab and the reason filter stay in the URL through Back and a reload', async ({ page }) => {
  await page.goto('/admin/feed/reports');
  await tab(page, TAB.closed).click();
  await pick(page.getByRole('combobox', { name: UI.reason, exact: true }), { label: REASON.other });
  await expect(page).toHaveURL(/tab=closed/);
  await expect(page).toHaveURL(/reason=other/);
  await expect(dataRows(page).first()).toBeVisible();
  const url = page.url();
  await follow(page, dataRows(page).first().getByRole('link'), /\/admin\/feed\/reports\/.+/);
  await page.goBack();
  await expect(page).toHaveURL(url);
  for (const pass of ['back', 'reload']) {
    if (pass === 'reload') await page.reload();
    await expect(tab(page, TAB.closed)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText(`${UI.reason}: ${REASON.other}`)).toBeVisible();
    await everyRow(dataRows(page), STATUS.closed);
  }
});

test('P4U-8: the «البلاغات» feed tab shows the open conversation reports from reports/counts', async ({ page }) => {
  await page.goto('/admin/feed/listings');
  const open = (await getJson<Counts>(page, '/api/admin/feed/reports/counts')).conversation.open;
  await expect(page.getByRole('navigation', { name: UI.tabs }).getByRole('link', { name: `${UI.reportsTab} (${open})`, exact: true })).toBeVisible();
});

test('P4U-9: a report\'s breadcrumb and feed tab are the list it is on: listing reports → listings, buy-request → buy requests, chats → reports', async ({ page }) => {
  const cases = [
    [2047, 'الإعلانات', /\/admin\/feed\/listings$/],
    [2048, 'طلبات الشراء', /\/admin\/feed\/buy-requests$/],
    [2041, UI.reportsTab, /\/admin\/feed\/reports$/],
  ] as const;
  for (const [n, list, back] of cases) {
    const r = await reportOf(page, n);
    await page.goto(`/admin/feed/reports/${r.id}`);
    const crumbs = page.getByRole('main').getByRole('navigation', { name: UI.reportsTab, exact: true });
    await expect(crumbs).toHaveText(new RegExp(`^سوق الأعلاف\\s*/\\s*${list}\\s*/\\s*بلاغ\\s*\\W*#${n}`));
    await expect(page.getByRole('navigation', { name: UI.tabs }).getByRole('link', { name: new RegExp(`^${list}`) })).toHaveAttribute('aria-current', 'page');
    await follow(page, crumbs.getByRole('link', { name: list, exact: true }), back);
    if (n === 2047) await expect(page.getByRole('tab', { name: /مُبلّغ عنها/ })).toHaveAttribute('aria-selected', 'true');
  }
});

test('#2041: the summary, the audit notice, the transcript, and the decisions allowedActions lists', async ({ page }) => {
  const transcriptCalls: string[] = [];
  page.on('request', (r) => r.url().includes('/transcript') && transcriptCalls.push(r.url()));
  await open(page, 2041);
  await expect(page.getByRole('link', { name: 'البلاغات', exact: true })).toBeVisible();

  const s = card(page, UI.summary);
  await expect(s).toContainText(REASON.fraud);
  await expect(s).toContainText('سلطان القحطاني');
  await expect(s).toContainText('مؤسسة السهل للأعلاف');
  await expect(s).toContainText('علف ماشية حلّاب');
  await expect(s).toContainText('11 نوفمبر 2026 · 9:18 ص'); // createdAt 2026-11-11T06:18Z in Riyadh
  await expect(s.getByText('بلاغات سابقة').locator('..')).toContainText('2');
  expect(await s.innerText()).not.toMatch(ISO);

  const tr = card(page, UI.transcript);
  await expect(tr.getByText(UI.audit)).toBeVisible();
  await expect(tr.getByText('السعر 148.00 ﷼ للكيس، حوّل عربونًا 500.00 ﷼ على الحساب قبل الشحن.')).toBeVisible();
  await expect(tr.getByText('مؤسسة السهل للأعلاف').first()).toBeVisible(); // senderId → participants
  await expect(tr.getByText('9:02 ص')).toBeVisible();
  await expect(tr.getByText('9:06 ص')).toBeVisible();
  await expect(tr.getByRole('img')).toHaveAttribute('src', /^\/login\/vendor\.jpg\?chat=/); // the mock's own-origin placeholder (E-1)
  await expect(tr.getByText('التحويل أولًا ثم نرسل الصورة.')).toBeVisible();
  await expect(tr.getByText('الرسالة المُبلَّغ عنها')).toHaveCount(0); // §12

  // The buttons are exactly allowedActions, in Figma order; warn was used already.
  const d = await detailOf(page, 2041);
  const label: Record<string, string> = { remove_content: UI.removeListing, warn: UI.warn, ban: UI.ban, dismiss: UI.dismiss, close: UI.close };
  const expected = ['remove_content', 'warn', 'ban', 'dismiss', 'close'].filter((a) => d.allowedActions.includes(a)).map((a) => label[a]);
  await expect.poll(() => decisions(page)).toEqual(expected);
  if (d.status === 'in_review') {
    expect(d.allowedActions).not.toContain('warn');
    expect(d.allowedActions).toContain('close');
  }
  await page.waitForLoadState('networkidle');
  expect(transcriptCalls).toHaveLength(1); // each read is an audit row
});

test('warn an open report: «قيد المعالجة», warn no longer offered, close instead of dismiss', async ({ page }) => {
  await open(page, 2045);
  if ((await detailOf(page, 2045)).allowedActions.includes('warn')) {
    // The reported user (فهد الدوسري) is banned already: no ban button; an open report offers dismiss, not close.
    const shown = await decisions(page);
    expect(shown).toEqual(expect.arrayContaining([UI.warn, UI.dismiss]));
    expect(shown).not.toContain(UI.ban);
    expect(shown).not.toContain(UI.close);
    await card(page, UI.decision).getByRole('button', { name: UI.warn }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox').fill('تنبيه أول');
    await dialog.getByRole('button', { name: UI.warn }).click();
    await expect(page.getByText(UI.warned)).toBeVisible();
  }
  await expect(card(page, UI.summary)).toContainText(STATUS.in_review);
  await expect(card(page, UI.decision).getByRole('button', { name: UI.warn })).toHaveCount(0);
  await expect(card(page, UI.decision).getByRole('button', { name: UI.close })).toBeVisible();
  await expect(card(page, UI.decision).getByRole('button', { name: UI.dismiss })).toHaveCount(0);
  await expect(card(page, UI.history)).toContainText('تنبيه أول');
});

test('remove the listing from #2041 (a reason is required): «الإعلان محذوف», removal no longer offered', async ({ page }) => {
  const calls: string[] = [];
  page.on('request', (r) => r.url().includes('/transcript') && calls.push(r.url()));
  await open(page, 2041);
  if ((await detailOf(page, 2041)).allowedActions.includes('remove_content')) {
    await card(page, UI.decision).getByRole('button', { name: UI.removeListing }).click();
    const dialog = page.getByRole('dialog');
    const confirm = dialog.getByRole('button', { name: /^إزالة/ });
    await expect(confirm).toBeDisabled(); // no reason picked yet
    await dialog.getByRole('button', { name: 'احتيال', exact: true }).click();
    await confirm.click();
    await expect(dialog).toBeHidden();
  }
  await expect(card(page, UI.summary)).toContainText(UI.removed);
  await expect(card(page, UI.decision).getByRole('button', { name: UI.removeListing })).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(calls).toHaveLength(1); // the action keeps the transcript, no second read
});

test('ban from #2041 (a reason is required): closed, the user shows as banned, #2046 closes by cascade', async ({ page }) => {
  await open(page, 2041);
  if ((await detailOf(page, 2041)).allowedActions.includes('ban')) {
    await card(page, UI.decision).getByRole('button', { name: UI.ban }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: UI.ban }).click();
    await expect(dialog).toBeVisible(); // the reason is required
    await dialog.getByRole('textbox').fill('طلب تحويل عربون قبل المعاينة وبلاغات متكررة');
    await dialog.getByRole('button', { name: UI.ban }).click();
    await expect(dialog).toBeHidden();
  }
  await expect(card(page, UI.summary)).toContainText(STATUS.closed);
  await expect(card(page, UI.summary)).toContainText(UI.banned);
  await expect(card(page, UI.decision).getByRole('button')).toHaveCount(0);
  await expect(card(page, UI.decision)).toContainText('أُغلق البلاغ');

  // #2046 was open against the same user: closed by the system, the history says so.
  await open(page, 2046);
  await expect(card(page, UI.summary)).toContainText(STATUS.closed);
  const h = card(page, UI.history);
  await expect(h).toContainText(`${UI.cascade} · ${UI.system}`);
  await expect(h).toContainText('ban #2041');
});

test('close an in-review report', async ({ page }) => {
  await open(page, 2044);
  if ((await detailOf(page, 2044)).allowedActions.includes('close')) {
    await card(page, UI.decision).getByRole('button', { name: UI.close }).click();
    await page.getByRole('dialog').getByRole('button', { name: UI.close }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  }
  await expect(card(page, UI.summary)).toContainText(STATUS.closed);
  await expect(card(page, UI.history)).toContainText('إغلاق');
});

test('a buy-request report: the target, no transcript; dismiss closes it', async ({ page }) => {
  const calls: string[] = [];
  page.on('request', (r) => r.url().includes('/transcript') && calls.push(r.url()));
  const r = await reportOf(page, 2048);
  await page.goto(`/admin/feed/reports/${r.id}`);
  await expect(card(page, UI.target)).toContainText('طلب شراء');
  await expect(card(page, UI.target)).toContainText('مطلوب 20 كيس شعير'); // context.title: the built Arabic title (§5.4)
  await expect(card(page, UI.target).getByRole('link').first()).toHaveAttribute('href', /\/admin\/feed\/buy-requests\//);
  await expect(page.getByRole('heading', { name: UI.transcript })).toHaveCount(0);
  if ((await detailOf(page, 2048)).allowedActions.includes('dismiss')) {
    expect(await decisions(page)).toContain(UI.removeRequest);
    await card(page, UI.decision).getByRole('button', { name: UI.dismiss }).click();
    await page.getByRole('dialog').getByRole('button', { name: UI.dismiss }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  }
  await expect(card(page, UI.summary)).toContainText(STATUS.closed);
  expect(calls).toEqual([]);
});

test('a stale page: the second dismiss gets 409, shows the API message and re-reads', async ({ page, context }) => {
  const r = await reportOf(page, 2047);
  await page.goto(`/admin/feed/reports/${r.id}`);
  // The listing report shows its post, not a transcript.
  await expect(card(page, UI.target)).toContainText('إعلان');
  await expect(page.getByRole('heading', { name: UI.transcript })).toHaveCount(0);
  const other = await context.newPage();
  await other.goto(`/admin/feed/reports/${r.id}`);
  await expect(card(other, UI.summary)).toBeVisible();
  if (!(await detailOf(page, 2047)).allowedActions.includes('dismiss')) return; // a retry: the first try used it
  for (const p of [page, other]) await expect(card(p, UI.decision).getByRole('button', { name: UI.dismiss })).toBeVisible();

  await card(page, UI.decision).getByRole('button', { name: UI.dismiss }).click();
  await page.getByRole('dialog').getByRole('button', { name: UI.dismiss }).click();
  await expect(card(page, UI.summary)).toContainText(STATUS.closed);

  await card(other, UI.decision).getByRole('button', { name: UI.dismiss }).click();
  await other.getByRole('dialog').getByRole('button', { name: UI.dismiss }).click();
  await expect(other.getByText(UI.stale)).toBeVisible();
  await expect(card(other, UI.summary)).toContainText(STATUS.closed); // re-read
  await expect(card(other, UI.decision).getByRole('button')).toHaveCount(0);
  await other.close();
});

test('chat off: the transcript area says so, the rest of the report works', async ({ page }) => {
  expect(await flags(page, { chat: false })).toBe(true);
  const r = await reportOf(page, 2041);
  await page.goto(`/admin/feed/reports/${r.id}`);
  await expect(card(page, UI.transcript).getByText(UI.chatOff)).toBeVisible();
  await expect(page.getByText('9:02 ص')).toHaveCount(0);
  await expect(card(page, UI.summary)).toContainText('مؤسسة السهل للأعلاف');
  await expect(card(page, UI.decision)).toBeVisible();
});

test('a staff member without the feed area gets the denied states', async ({ page, context }) => {
  const r = await reportOf(page, 2041);
  await limited(context);
  await page.goto('/admin/feed/reports');
  await expect(page.getByText(UI.deniedList)).toBeVisible();
  await expect(page.getByText(UI.deniedBody)).toBeVisible();
  await page.goto(`/admin/feed/reports/${r.id}`);
  await expect(page.getByText(UI.deniedDetail)).toBeVisible();
  await expect(page.getByRole('button', { name: 'رجوع' })).toBeVisible();
});

test('an unknown report is not found; with feed off the pages are not found', async ({ page }) => {
  await page.goto('/admin/feed/reports/c1000000-0000-4000-8000-000000009999');
  await expect(page.getByText(UI.notFound)).toBeVisible();
  expect(await flags(page, { feed: false })).toBe(true);
  await page.goto('/admin/feed/reports');
  await expect(page.getByText(UI.notFound)).toBeVisible();
  await expect(page.getByText(UI.title)).toHaveCount(0);
});

test('English: labels, times and the transcript in English', async ({ page }) => {
  const r = await reportOf(page, 2041);
  await page.goto('/en/admin/feed/reports');
  await expect(page.getByRole('heading', { level: 1, name: 'Chat reports' })).toBeVisible();
  await expect(page.getByRole('tab', { name: /^New/ })).toHaveAttribute('aria-selected', 'true');
  await page.goto(`/en/admin/feed/reports/${r.id}`);
  await expect(page.getByRole('heading', { level: 1, name: /Report .*2041/ })).toBeVisible();
  const s = card(page, 'Report details');
  await expect(s).toContainText('Fraud or misleading price');
  await expect(s).toContainText('11 November 2026 · 9:18 AM');
  await expect(card(page, 'Conversation').getByText('9:02 AM')).toBeVisible();
  await expect(page.getByText('You can see these messages because the conversation was reported, and this view is logged')).toBeVisible();
});
