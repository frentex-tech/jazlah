import { expect, test, type Page } from '@playwright/test';
import { addDays, riyadhToday } from '../src/lib/date';
import { follow, getJson, kitchensFlag as flag, signInAs } from './helpers';
import { pick, pickDate } from './pickers';

// KIT-DSH-1 wiring (feature/128-kitchens-wiring): the `kitchens` flag on the admin product (order type, «خيارات الطبخ»),
// the order detail («الطبخ», JZ-261110-0470 on src/features/orders/backend.mock.ts), the operations settings (the cooking
// assign lead) and the home's attention row. One mock store for the run: what a test changes it puts back, figures
// another spec can move are read from the API, and the flag is turned off after each test.

const RIBS = 'b1000000-0000-4000-8000-000000000005'; // JAZLA's «ضلوع غنم للمشاوي»: مندي لحم 90.00, كبسة لحم 85.00
const SEEDED_COOK = { cookOptions: [{ dishId: 'd1000000-0000-4000-8000-000000000001', extraPriceHalalas: 9000 }, { dishId: 'd1000000-0000-4000-8000-000000000003', extraPriceHalalas: 8500 }] };
const COOKED_ORDER = 'JZ-261110-0470';
const COOKING_LINES = ['أُسند الطبخ إلى المطبخ', 'أُرسل اللحم إلى المطبخ', 'استلم المطبخ اللحم', 'بدأ الطبخ', 'الطبخ جاهز'];

const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const h1 = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
const unique = () => String(Date.now()).slice(-7);
const put = (page: Page, url: string, body: unknown) =>
  page.evaluate(async ([u, b]) => (await fetch(u as string, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).status, [url, body] as const);
const patch = (page: Page, url: string, body: unknown) =>
  page.evaluate(async ([u, b]) => (await fetch(u as string, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).status, [url, body] as const);

test.beforeEach(async ({ context }) => {
  await signInAs(context, ['admin']);
});
test.afterEach(async ({ page }) => {
  expect(await flag(page, false)).toBe(true);
  expect(await adhaFlag(page, false)).toBe(true);
});

/** The `adha` flag through the settings route (the mock's flags), as `kitchensFlag`. */
const adhaFlag = async (page: Page, on: boolean) => {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adha: v }) })).ok, on);
};

async function openRibs(page: Page, prefix = '') {
  await page.goto(`${prefix}/admin/catalog/products`);
  const name = prefix ? 'Lamb ribs for grilling' : 'ضلوع غنم للمشاوي';
  await page.getByRole('searchbox', { name: prefix ? 'Search by product or store' : 'ابحث باسم المنتج أو المتجر' }).fill(name);
  await follow(page, page.getByRole('link', { name: `${prefix ? 'Open' : 'فتح'} ${name}` }), new RegExp(`/admin/catalog/products/${RIBS}$`));
  await h1(page, name);
}
async function openCookedOrder(page: Page, prefix = '') {
  await page.goto(`${prefix}/admin/orders?q=${COOKED_ORDER}`);
  await follow(page, page.getByRole('link', { name: `${prefix ? 'Open order' : 'فتح الطلب'} ${COOKED_ORDER}` }), /\/admin\/orders\/[0-9a-f-]{36}$/);
}

test.describe('the admin product', () => {
  test('flag on: «خيارات الطبخ» lists the seeded dishes, refuses a dish twice, saves and keeps it after a reload', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    await openRibs(page);
    await expect(page.getByRole('heading', { name: 'نوع الطلب' })).toBeVisible();
    await expect(page.getByLabel('النوع', { exact: true })).toHaveText(/لحم جاهز/);
    await expect(page.getByRole('heading', { name: 'خيارات الطبخ' })).toBeVisible();
    await expect(page.getByLabel('طبق الخيار 1')).toHaveText(/مندي لحم/);
    await expect(page.getByLabel('سعر طبخ الخيار 1')).toHaveValue('90.00');
    await expect(page.getByLabel('طبق الخيار 2')).toHaveText(/كبسة لحم/);
    await expect(page.getByLabel('سعر طبخ الخيار 2')).toHaveValue('85.00');

    try {
      // The pickers leave out a dish another row has, so the duplicate reaches the API as an edited request: its
      // VALIDATION_FAILED `cookOptions.1.dishId` lands on the second row.
      await page.route(`**/api/admin/products/${RIBS}/cooking`, async (route) => {
        const req = route.request();
        if (req.method() !== 'PUT') return route.continue();
        const body = req.postDataJSON() as typeof SEEDED_COOK;
        body.cookOptions[1]!.dishId = body.cookOptions[0]!.dishId;
        return route.continue({ postData: JSON.stringify(body) });
      });
      await page.getByRole('button', { name: 'حفظ خيارات الطبخ' }).click();
      await expect(page.getByRole('alert').filter({ hasText: 'الطبق مكرر' })).toHaveCount(1);
      await page.unroute(`**/api/admin/products/${RIBS}/cooking`);

      await page.getByLabel('سعر طبخ الخيار 2').fill('87.5');
      const sent = page.waitForRequest((r) => r.url().endsWith(`/api/admin/products/${RIBS}/cooking`) && r.method() === 'PUT');
      await page.getByRole('button', { name: 'حفظ خيارات الطبخ' }).click();
      expect((await sent).postDataJSON()).toEqual({ cookOptions: [SEEDED_COOK.cookOptions[0], { ...SEEDED_COOK.cookOptions[1], extraPriceHalalas: 8750 }] });
      await toast(page, 'حُفظت خيارات الطبخ.');
      await expect(page.getByRole('alert').filter({ hasText: 'الطبق مكرر' })).toHaveCount(0);
      await page.reload();
      await expect(page.getByLabel('طبق الخيار 2')).toHaveText(/كبسة لحم/);
      await expect(page.getByLabel('سعر طبخ الخيار 2')).toHaveValue('87.50');
    } finally {
      expect(await put(page, `/api/admin/products/${RIBS}/cooking`, SEEDED_COOK)).toBe(200);
    }
  });

  test('flag on: a new cooked dish wants its dish, goes by delivery only, and has no cook options once saved', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    await page.goto('/admin/catalog/products');
    await follow(page, page.getByRole('link', { name: 'إضافة منتج' }), /\/admin\/catalog\/products\/new$/);
    await h1(page, 'منتج جديد');
    await expect(page.getByRole('heading', { name: 'خيارات الطبخ' })).toHaveCount(0); // not before the first save

    const name = `مندي اختبار ${unique()}`;
    await page.getByLabel('اسم المنتج', { exact: true }).fill(name);
    await page.getByLabel('اسم المنتج بالإنجليزية').fill('Test mandi');
    await pick(page.getByLabel('التصنيف', { exact: true }), { label: 'الأغنام' });
    await page.getByRole('button', { name: 'إضافة حجم' }).click();
    await page.getByLabel('وزن الحجم 1 بالجرام').fill('4000');
    await page.getByLabel('سعر الحجم 1').fill('250');
    const pickup = page.getByRole('switch', { name: 'الاستلام من المتجر' });
    if ((await pickup.getAttribute('aria-checked')) !== 'true') await pickup.click();
    await expect(pickup).toHaveAttribute('aria-checked', 'true');

    await pick(page.getByLabel('النوع', { exact: true }), 'cooked');
    await expect(pickup).toHaveAttribute('aria-checked', 'false');
    await expect(pickup).toBeDisabled();
    await expect(page.getByRole('switch', { name: 'التوصيل متاح' })).toHaveAttribute('aria-checked', 'true');

    let posted = 0;
    page.on('request', (r) => void (r.method() === 'POST' && r.url().endsWith('/api/admin/catalog/products') && posted++));
    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    await expect(page.getByLabel('الطبق', { exact: true })).toHaveAccessibleDescription(/اختر الطبق\./);
    await expect(page).toHaveURL(/\/products\/new$/);
    expect(posted).toBe(0);

    await pick(page.getByLabel('الطبق', { exact: true }), { label: 'مندي لحم' });
    await expect(pickup).toHaveAttribute('aria-checked', 'false');
    await expect(pickup).toBeDisabled();
    const sent = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/admin/catalog/products'));
    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    expect((await sent).postDataJSON()).toMatchObject({ orderType: 'cooked', dishId: 'd1000000-0000-4000-8000-000000000001', fulfilment: 'delivery' });
    await toast(page, `تم حفظ ${name}`);
    await expect(page).toHaveURL(/\/admin\/catalog\/products\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { name: 'خيارات الطبخ' })).toHaveCount(0);
    await page.reload();
    await h1(page, name);
    await expect(page.getByLabel('النوع', { exact: true })).toHaveText(/طبق مطبوخ/);
    await expect(page.getByLabel('الطبق', { exact: true })).toHaveText(/مندي لحم/);
    await expect(page.getByRole('switch', { name: 'الاستلام من المتجر' })).toBeDisabled();
    await expect(page.getByRole('heading', { name: 'خيارات الطبخ' })).toHaveCount(0);
  });

  test('flag off: no order type or cook options, and the save sends no orderType', async ({ page }) => {
    expect(await flag(page, false)).toBe(true);
    await openRibs(page);
    await expect(page.getByRole('heading', { name: 'التجهيز والتوصيل' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'نوع الطلب' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'خيارات الطبخ' })).toHaveCount(0);
    const sent = page.waitForRequest((r) => r.method() === 'PUT' && r.url().endsWith(`/api/admin/catalog/products/${RIBS}`));
    await page.getByRole('button', { name: 'حفظ التعديلات' }).click();
    const body = (await sent).postDataJSON() as Record<string, unknown>;
    expect(body).not.toHaveProperty('orderType');
    expect(body).not.toHaveProperty('dishId');
    await toast(page, 'تم حفظ ضلوع غنم للمشاوي');
  });

  test('flag on: saving a ready-meat product without touching its type sends no orderType or dishId', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    await openRibs(page);
    await expect(page.getByLabel('النوع', { exact: true })).toHaveText(/لحم جاهز/);
    const sent = page.waitForRequest((r) => r.method() === 'PUT' && r.url().endsWith(`/api/admin/catalog/products/${RIBS}`));
    await page.getByRole('button', { name: 'حفظ التعديلات' }).click();
    const body = (await sent).postDataJSON() as Record<string, unknown>;
    expect(body).not.toHaveProperty('orderType');
    expect(body).not.toHaveProperty('dishId');
    await toast(page, 'تم حفظ ضلوع غنم للمشاوي');
  });

  test('flag on: a NOT_FOUND that is not the dish shows the save error, not the dish field', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    await openRibs(page);
    await pick(page.getByLabel('النوع', { exact: true }), 'cooked');
    await pick(page.getByLabel('الطبق', { exact: true }), { label: 'مندي لحم' });
    // The product itself is gone (no `details.field`): the edit never reaches the mock, so the ribs stay ready meat.
    await page.route(`**/api/admin/catalog/products/${RIBS}`, (route) =>
      route.request().method() === 'PUT' ? route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'NOT_FOUND' }) }) : route.continue());
    const sent = page.waitForRequest((r) => r.method() === 'PUT' && r.url().endsWith(`/api/admin/catalog/products/${RIBS}`));
    await page.getByRole('button', { name: 'حفظ التعديلات' }).click();
    expect((await sent).postDataJSON()).toMatchObject({ orderType: 'cooked', dishId: 'd1000000-0000-4000-8000-000000000001' });
    await toast(page, 'تعذّر حفظ المنتج. حاول مرة أخرى.');
    await expect(page.getByText('هذا الطبق لم يعد موجودًا، اختر طبقًا آخر.')).toHaveCount(0);
    await expect(page.getByLabel('الطبق', { exact: true })).not.toHaveAccessibleDescription(/لم يعد موجودًا/);
  });

  test('adha on, kitchens off: the type offers ready meat and «أضحية» only, with no cook options', async ({ page }) => {
    expect(await adhaFlag(page, true)).toBe(true);
    await openRibs(page);
    await expect(page.getByText('لحم جاهز يُطلب كما هو، أو أضحية تُحجز في موسم الأضاحي.')).toBeVisible();
    await page.getByLabel('النوع', { exact: true }).click();
    await expect(page.getByRole('option')).toHaveText(['لحم جاهز', 'أضحية']);
    await page.getByRole('option', { name: 'لحم جاهز' }).click();
    await expect(page.getByRole('heading', { name: 'خيارات الطبخ' })).toHaveCount(0);
  });

  test('QA F-2: a new Adha product wants a cut, saves as adha, edits its cook options, and with the flag off must change type', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    expect(await adhaFlag(page, true)).toBe(true);
    await page.goto('/admin/catalog/products');
    await follow(page, page.getByRole('link', { name: 'إضافة منتج' }), /\/admin\/catalog\/products\/new$/);
    const name = `أضحية اختبار ${unique()}`;
    await page.getByLabel('اسم المنتج', { exact: true }).fill(name);
    await page.getByLabel('اسم المنتج بالإنجليزية').fill('Test sacrifice');
    await pick(page.getByLabel('التصنيف', { exact: true }), { label: 'الأغنام' });
    await page.getByRole('button', { name: 'إضافة حجم' }).click();
    await page.getByLabel('وزن الحجم 1 بالجرام').fill('20000');
    await page.getByLabel('سعر الحجم 1').fill('1500');
    await pick(page.getByLabel('النوع', { exact: true }), 'adha');
    await expect(page.getByLabel('النوع', { exact: true })).toHaveAccessibleDescription(/تحتاج طريقة تقطيع واحدة على الأقل/);

    // No cut (a new product has none): the API's VALIDATION_FAILED `cuttings` adhaNeedsCutting lands on «طرق التقطيع».
    const cuts = page.getByRole('group', { name: 'طرق التقطيع' });
    await expect(cuts.getByRole('button', { pressed: true })).toHaveCount(0);
    const refused = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/api/admin/catalog/products'));
    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    expect((await refused).status()).toBe(400);
    await expect(page.getByRole('alert').filter({ hasText: 'منتج الأضحية يحتاج طريقة تقطيع واحدة على الأقل' })).toBeVisible();
    await expect(page).toHaveURL(/\/products\/new$/);

    await cuts.getByRole('button').first().click();
    const sent = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/admin/catalog/products'));
    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    expect((await sent).postDataJSON()).toMatchObject({ orderType: 'adha' });
    await toast(page, `تم حفظ ${name}`);
    await expect(page).toHaveURL(/\/admin\/catalog\/products\/[0-9a-f-]{36}$/);

    // The Adha product's cook options are edited here (kitchens §5.4), not read-only.
    await expect(page.getByText('الأطباق التي يختارها العميل في «اطبخها لي» للأضحية', { exact: false })).toBeVisible();
    await page.getByRole('button', { name: 'إضافة طبق' }).click();
    await pick(page.getByLabel('طبق الخيار 1'), { label: 'مندي لحم' });
    await page.getByLabel('سعر طبخ الخيار 1').fill('60');
    const cook = page.waitForRequest((r) => r.method() === 'PUT' && /\/api\/admin\/products\/[0-9a-f-]{36}\/cooking$/.test(r.url()));
    await page.getByRole('button', { name: 'حفظ خيارات الطبخ' }).click();
    expect((await cook).postDataJSON()).toEqual({ cookOptions: [{ dishId: 'd1000000-0000-4000-8000-000000000001', extraPriceHalalas: 6000 }] });
    await toast(page, 'حُفظت خيارات الطبخ.');
    await page.reload();
    await h1(page, name);
    await expect(page.getByLabel('النوع', { exact: true })).toHaveText(/أضحية/);
    await expect(page.getByLabel('طبق الخيار 1')).toHaveText(/مندي لحم/);

    // The flag off: the saved type stays listed with why it cannot be kept, the API refuses it, ready meat saves.
    expect(await adhaFlag(page, false)).toBe(true);
    await page.reload();
    await h1(page, name);
    const type = page.getByLabel('النوع', { exact: true });
    await expect(type).toHaveText(/أضحية/);
    await expect(type).toHaveAccessibleDescription(/فلا يُحفظ المنتج أضحية/);
    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    await expect(type).toHaveAccessibleDescription(/خدمة الأضاحي غير مفعّلة حاليًا، اختر نوعًا آخر\./);
    await pick(type, 'ready_meat');
    const put = page.waitForRequest((r) => r.method() === 'PUT' && /\/api\/admin\/catalog\/products\/[0-9a-f-]{36}$/.test(r.url()));
    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    expect((await put).postDataJSON()).toMatchObject({ orderType: 'ready_meat' });
    await toast(page, `تم حفظ ${name}`);
    await page.reload();
    await page.getByLabel('النوع', { exact: true }).click();
    await expect(page.getByRole('option')).toHaveText(['لحم جاهز', 'طبق مطبوخ']);
  });

  test('/en: the product sections in English, dir=ltr', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    await openRibs(page, '/en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.getByRole('heading', { name: 'Order type' })).toBeVisible();
    await expect(page.getByLabel('Type', { exact: true })).toHaveText(/Ready meat/);
    await expect(page.getByRole('heading', { name: 'Cook options' })).toBeVisible();
    await expect(page.getByLabel('Option 1 dish')).toHaveText(/Lamb mandi/);
    await expect(page.getByRole('button', { name: 'Save cook options' })).toBeVisible();
    expect(await adhaFlag(page, true)).toBe(true);
    await page.reload();
    await page.getByLabel('Type', { exact: true }).click();
    await expect(page.getByRole('option')).toHaveText(['Ready meat', 'Cooked dish', 'Adha sacrifice']);
  });
});

test.describe('the admin order', () => {
  test('flag on: the «الطبخ» card, no «جاهز», its day on «مهام الطبخ», the timeline line, and the API refuses ready', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    await openCookedOrder(page);
    const card = page.getByRole('region', { name: 'الطبخ', exact: true });
    await expect(card).toContainText('اللحم قيد التجهيز');
    await expect(card).toContainText('مطبخ الريان');
    await expect(card).toContainText('مندي لحم × 4 · 16 شخصًا'); // 16: the «many» plural
    await expect(card).toContainText('4:00 عصرًا');
    // The line names its cook dish (§5.5), so its price with the cook extra reads right.
    await expect(page.getByRole('table', { name: /المنتجات/ })).toContainText('الطبق: مندي');
    const actions = page.getByRole('group', { name: 'تحديث حالة الطلب' });
    await expect(page.getByRole('button', { name: 'جاهز', exact: true })).toHaveCount(0);
    await expect(actions.getByRole('button', { name: 'جاهز', exact: true })).toHaveCount(0);
    const timeline = page.getByRole('region', { name: 'السجل الكامل' });
    await expect(timeline.getByText('أُسند الطبخ إلى المطبخ')).toHaveCount(1);

    // A direct move to ready: the kitchen marks it.
    const id = page.url().split('/').pop()!;
    const res = await page.evaluate(async (u) => {
      const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: 'ready' }) });
      return { status: r.status, body: (await r.json()) as { code?: string } };
    }, `/api/admin/orders/${id}/transition`);
    expect(res).toMatchObject({ status: 409, body: { code: 'ORDER_READY_BY_KITCHEN' } });

    const tomorrow = addDays(riyadhToday(), 1);
    await follow(page, card.getByRole('link', { name: 'فتح في مهام الطبخ' }), new RegExp(`/admin/cooking\\?date=${tomorrow}$`));
    await h1(page, 'مهام الطبخ');
    const tabs = page.getByRole('group', { name: 'أيام المهام' }).getByRole('button');
    await expect(tabs.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(tabs.nth(0)).toHaveAttribute('aria-pressed', 'false');
  });

  test('flag off: no cooking card and no cooking lines in the timeline', async ({ page }) => {
    expect(await flag(page, false)).toBe(true);
    await openCookedOrder(page);
    const timeline = page.getByRole('region', { name: 'السجل الكامل' });
    await expect(timeline).toBeVisible();
    await expect(page.getByRole('region', { name: 'الطبخ', exact: true })).toHaveCount(0);
    for (const line of COOKING_LINES) await expect(timeline.getByText(line)).toHaveCount(0);
  });

  test('/en: the cooking card in English, dir=ltr', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    await openCookedOrder(page, '/en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    const card = page.getByRole('region', { name: 'Cooking', exact: true });
    await expect(card).toContainText('Meat being prepared');
    await expect(card).toContainText('Al Rayyan Kitchen');
    await expect(card).toContainText('Lamb mandi × 4 · 16 people');
    await expect(card).toContainText('4:00 PM');
    await expect(card.getByRole('link', { name: 'Open in cooking jobs' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Full history' }).getByText('Cooking assigned to the kitchen')).toHaveCount(1);
  });
});

test.describe('the admin orders board', () => {
  const tomorrow = () => addDays(riyadhToday(), 1);
  const openBoard = async (page: Page) => {
    await page.goto('/admin/orders');
    await follow(page, page.getByRole('link', { name: 'لوحة مباشرة' }), /\/admin\/orders\/board$/);
    await pickDate(page.getByLabel('التاريخ', { exact: true }), tomorrow());
    return page.getByRole('region', { name: 'قيد التجهيز' });
  };

  test('flag on: no quick «جاهز للتسليم» on the cooked order; flag off: back', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    let lane = await openBoard(page);
    const cooked = lane.getByRole('article', { name: `فتح الطلب ${COOKED_ORDER}` });
    await expect(cooked).toBeVisible();
    await expect(cooked.getByRole('button', { name: 'جاهز للتسليم' })).toHaveCount(0);

    expect(await flag(page, false)).toBe(true);
    lane = await openBoard(page);
    await expect(lane.getByRole('article', { name: `فتح الطلب ${COOKED_ORDER}` }).getByRole('button', { name: 'جاهز للتسليم' })).toBeVisible();
  });
});

test.describe('the operations settings', () => {
  const LABEL = 'إسناد مهام الطبخ (بالدقائق)';
  const open = async (page: Page, prefix = '') => {
    await page.goto(`${prefix}/admin/settings/operations`);
    await h1(page, prefix ? 'Operations settings' : 'الإعدادات التشغيلية');
  };
  const save = (page: Page) => page.getByRole('button', { name: 'حفظ التغييرات' }).click();

  test('flag on: the cooking assign lead checks its range, saves and reloads', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    await open(page);
    const lead = page.getByLabel(LABEL);
    await expect(lead).toHaveValue('420');
    try {
      for (const bad of ['59', '2881']) {
        await lead.fill(bad);
        await save(page);
        await expect(lead).toHaveAccessibleDescription(/أدخل عدد دقائق من 60 إلى 2880/);
      }
      await lead.fill('480');
      const sent = page.waitForRequest((r) => r.method() === 'PATCH' && r.url().endsWith('/api/admin/settings/operations'));
      await save(page);
      expect((await sent).postDataJSON()).toMatchObject({ cookingAssignLeadMinutes: 480 });
      await toast(page, 'تم حفظ الإعدادات التشغيلية');
      await page.reload();
      await expect(page.getByLabel(LABEL)).toHaveValue('480');
    } finally {
      expect(await patch(page, '/api/admin/settings/operations', { cookingAssignLeadMinutes: 420 })).toBe(200);
    }
  });

  test('flag off: no lead field, and a save sends no cookingAssignLeadMinutes', async ({ page }) => {
    expect(await flag(page, false)).toBe(true);
    await open(page);
    await expect(page.getByLabel('الحد الأقصى للطلبات يوميًا')).toBeVisible();
    await expect(page.getByLabel(LABEL)).toHaveCount(0);
    const sent = page.waitForRequest((r) => r.method() === 'PATCH' && r.url().endsWith('/api/admin/settings/operations'));
    await save(page);
    expect((await sent).postDataJSON()).not.toHaveProperty('cookingAssignLeadMinutes');
    await toast(page, 'تم حفظ الإعدادات التشغيلية');
  });

  test('/en: the lead field in English, dir=ltr', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    await open(page, '/en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.getByLabel('Assign cooking jobs (minutes)')).toHaveValue('420');
  });
});

test.describe('the admin home', () => {
  type Summary = { noKitchen: { count: number } };
  const withoutKitchen = async (page: Page) => {
    const today = riyadhToday();
    const [a, b] = await Promise.all([today, addDays(today, 1)].map((d) => getJson<Summary>(page, `/api/admin/cooking-jobs/summary?date=${d}`)));
    return a!.noKitchen.count + b!.noKitchen.count;
  };
  const ar = (n: number) =>
    ({ zero: 'لا مهام طبخ بلا مطبخ', one: 'مهمة طبخ واحدة بلا مطبخ', two: 'مهمتا طبخ بلا مطبخ', few: `${n} مهام طبخ بلا مطبخ`, many: `${n} مهمة طبخ بلا مطبخ`, other: `${n} مهمة طبخ بلا مطبخ` })[new Intl.PluralRules('ar').select(n)]!;

  test('flag on: the attention row counts the jobs without a kitchen today and tomorrow, and opens «مهام الطبخ»', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    const count = await withoutKitchen(page);
    await page.goto('/admin');
    await h1(page, 'لوحة المعلومات');
    const attention = page.getByRole('region', { name: 'تحتاج انتباهك', exact: true });
    await expect(attention).toContainText('3 شحنات متعثرة');
    if (count === 0) {
      // Another spec assigned every job: the row is shown only while some job has no kitchen.
      await expect(attention.getByText('بلا مطبخ')).toHaveCount(0);
      return;
    }
    const link = attention.getByRole('link', { name: ar(count), exact: true });
    await expect(link).toBeVisible();
    await expect(attention.getByRole('listitem').filter({ has: page.getByRole('link', { name: ar(count), exact: true }) })).toContainText('مطابخ');
    await follow(page, link, /\/admin\/cooking$/);
    await h1(page, 'مهام الطبخ');
  });

  test('flag off: no cooking row, the home as before', async ({ page }) => {
    expect(await flag(page, false)).toBe(true);
    await page.goto('/admin');
    const attention = page.getByRole('region', { name: 'تحتاج انتباهك', exact: true });
    await expect(attention).toContainText('3 شحنات متعثرة');
    await expect(attention.getByRole('listitem')).toHaveCount(1);
    await expect(attention.getByText('بلا مطبخ')).toHaveCount(0);
  });

  test('/en: the attention row in English, dir=ltr', async ({ page }) => {
    expect(await flag(page, true)).toBe(true);
    const count = await withoutKitchen(page);
    await page.goto('/en/admin');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    const attention = page.getByRole('region', { name: 'Needs your attention', exact: true });
    await expect(attention).toContainText('3 late shipments');
    if (count === 0) return expect(attention.getByText('without a kitchen')).toHaveCount(0);
    await expect(attention.getByRole('link', { name: `${count} cooking job${count === 1 ? '' : 's'} without a kitchen`, exact: true })).toHaveAttribute('href', /\/en\/admin\/cooking$/);
  });
});
