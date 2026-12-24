import { expect, test, type Page } from '@playwright/test';
import { signInAs } from './helpers';

// Every panel page, with one detail page per list (the first row's link), at phone, tablet and desktop widths.
const LISTS: Record<string, string[]> = {
  admin: ['/admin', '/admin/orders', '/admin/vendors', '/admin/vendors?tab=applications', '/admin/catalog/products', '/admin/catalog/products/new', '/admin/catalog/review', '/admin/catalog/categories', '/admin/marketing/coupons', '/admin/marketing/coupons/new', '/admin/settings/operations', '/admin/settings/coverage', '/admin/denied'],
  vendor: ['/vendor', '/vendor/orders', '/vendor/products', '/vendor/products/new', '/vendor/schedule', '/vendor/store', '/vendor/denied'],
  kitchen: ['/kitchen'],
};
const DETAIL = /\/(admin\/orders|admin\/vendors|admin\/catalog\/products|admin\/marketing\/coupons|vendor\/orders|vendor\/products)\/[^/?]+$/;

/** Widest elements that stick out of the viewport, to name the offender when the page scrolls sideways. */
const overflow = (page: Page) =>
  page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= w) return [];
    // Only what sticks out of the page itself: content inside a box that scrolls or clips is that box's business.
    const clipped = (e: Element) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true; return false; };
    return [...document.querySelectorAll('body *')]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1) && !clipped(e); })
      .slice(0, 5)
      .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 80)}`);
  });

for (const [panel, paths] of Object.entries(LISTS)) {
  test(`${panel} pages have no sideways scroll at 360, 768, 820, 1024 and 1280`, async ({ page, context }) => {
    test.setTimeout(420_000);
    await signInAs(context, [panel]);
    const all = [...paths];
    for (const p of paths) {
      await page.goto(p);
      await page.waitForLoadState('networkidle');
      const href = await page.locator('main a[href]').evaluateAll((as, re) => as.map((a) => a.getAttribute('href')!).find((h) => new RegExp(re).test(h) && !h.endsWith('/new')), DETAIL.source);
      if (href && !all.includes(href)) all.push(href);
    }
    const bad: string[] = [];
    // 1024–1279: the side nav is back beside the content, the tightest desktop width.
    for (const width of [360, 768, 820, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const p of all) {
        await page.goto(p);
        await page.waitForLoadState('networkidle');
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}${p.replace(/[/?=]/g, '_')}.png`, fullPage: true });
        const o = await overflow(page);
        if (o.length) bad.push(`${width} ${p}: ${o.join(' | ')}`);
      }
    }
    expect(bad).toEqual([]);
  });
}

/** Shoots and checks the page as it is now; `name` labels it. */
async function check(page: Page, bad: string[], width: number, name: string) {
  await page.waitForLoadState('networkidle');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}_public_${name}.png`, fullPage: true });
  const o = await overflow(page);
  if (o.length) bad.push(`${width} ${name}: ${o.join(' | ')}`);
}

// Signed out: the sign-in pages (every panel, English, the code step), the vendor application's own sign-in, the
// panel picker, and the not-found page. The sign-in photo panel is desktop only.
test('the public pages have no sideways scroll at 360, 390, 768, 820 and 1024', async ({ browser }) => {
  test.setTimeout(300_000);
  const bad: string[] = [];
  for (const width of [360, 390, 768, 820, 1024]) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, locale: 'ar-SA' });
    const page = await context.newPage();
    for (const p of ['/login', '/login?panel=vendor', '/login?panel=kitchen', '/en/login', '/vendor/apply', '/vendor/application', '/nowhere']) {
      await page.goto(p);
      await check(page, bad, width, p.replace(/[/?=]/g, '_'));
    }
    // /en/login above left NEXT_LOCALE=en: the code step runs in Arabic again.
    await context.clearCookies();
    await page.goto('/login');
    await page.getByLabel('رقم الجوال').fill('0500000004');
    await page.getByRole('button', { name: 'إرسال الرمز' }).click();
    await expect(page.getByRole('heading', { name: 'أدخل رمز التحقق' })).toBeVisible();
    await check(page, bad, width, 'otp');
    await expect(page.getByRole('button', { name: 'تأكيد' })).toBeInViewport();
    if (width < 1024) await expect(page.locator('aside')).toBeHidden();
    await context.close();
    const picker = await browser.newContext({ viewport: { width, height: 800 }, locale: 'ar-SA' });
    await signInAs(picker, ['admin', 'vendor']);
    const pp = await picker.newPage();
    await pp.goto('/login/choose');
    await check(pp, bad, width, 'choose');
    await picker.close();
  }
  expect(bad).toEqual([]);
});

test('below 1024px the side nav is a drawer from the top-bar menu', async ({ page, context }) => {
  await signInAs(context, ['vendor']);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/vendor');
  const nav = page.getByRole('navigation', { name: 'القائمة الرئيسية' });
  await expect(nav).toBeHidden();
  // A tap before hydration does nothing: tap again until the drawer is open.
  await expect(async () => {
    await page.getByRole('button', { name: 'فتح القائمة' }).click();
    await expect(nav).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
  await nav.getByRole('link', { name: 'منتجاتي' }).click();
  await expect(page).toHaveURL(/\/vendor\/products$/);
  await expect(nav).toBeHidden();
});
