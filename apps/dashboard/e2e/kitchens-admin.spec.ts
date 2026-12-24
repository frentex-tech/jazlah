import { expect, test, type Page } from '@playwright/test';
import { follow, getJson, kitchensFlag as flag, signInAs } from './helpers';

// KIT-DSH-1 on src/features/kitchens/backend.mock.ts: four kitchens (مطبخ شمال الرياض full today, مطبخ الدرعية paused),
// six users (+966551234567 active at the central kitchen), six dishes. One mock store for the run: what a test creates
// carries a unique name, seeded rows are only read, and the flag is turned off after each test.

const h1 = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const table = (page: Page, name: string) => page.getByRole('table', { name });
const row = (page: Page, tableName: string, text: string) => table(page, tableName).getByRole('row').filter({ hasText: text });
const unique = () => String(Date.now()).slice(-7);

type Kitchen = { id: string; name: { ar: string; en: string } };
/** A kitchen of the test's own, created through the API (the seeded ones stay as they are). */
async function newKitchen(page: Page, tag: string) {
  const body = {
    name: { ar: `مطبخ اختبار ${tag}`, en: `Test kitchen ${tag}` }, city: 'الرياض', address: 'طريق الملك فهد، حي العليا',
    location: { lat: 24.7, lng: 46.7 }, phone: null, zoneIds: [], dishIds: [], dailyCapacity: 50, status: 'active',
  };
  return page.evaluate(async (b) => (await (await fetch('/api/admin/kitchens', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).json()) as Kitchen, body);
}

test.beforeEach(async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
});
test.afterEach(async ({ page }) => {
  expect(await flag(page, false)).toBe(true);
});

test('the list shows each kitchen with its badge and the today card with its counts', async ({ page }) => {
  await page.goto('/admin/kitchens');
  await h1(page, 'المطابخ');
  for (const [name, badge, capacity, load] of [
    ['مطبخ جزلة المركزي', 'نشط', '120 طبقًا', '84 طبقًا'],
    ['مطبخ شمال الرياض', 'مكتمل اليوم', '80 طبقًا', '80 طبقًا'],
    ['مطبخ الدرعية', 'موقوف مؤقتًا', '40 طبقًا', '0 طبق'],
  ] as const) {
    const r = row(page, 'المطابخ', name);
    await expect(r.getByRole('cell').nth(5)).toHaveText(badge);
    await expect(r.getByRole('cell').nth(2)).toHaveText(capacity);
    await expect(r.getByRole('cell').nth(3)).toHaveText(load);
  }
  await expect(row(page, 'المطابخ', 'مطبخ الخرج').getByRole('cell').nth(5)).toHaveText('نشط');

  // The card reads the cooking-jobs summary, the same figures as «مهام الطبخ».
  const today = await getJson<{ date: string; days: { date: string; count: number }[]; kpis: { unassigned: number } }>(page, '/api/admin/cooking-jobs/summary');
  const tasks = today.days.find((d) => d.date === today.date)?.count ?? 0;
  const card = page.getByRole('region', { name: 'مهام الطبخ اليوم' });
  await expect(card).toContainText(String(tasks));
  // Arabic plurals: one unassigned job reads «مهمة واحدة», two «مهمتان».
  const unassigned = ['لا مهام', 'مهمة واحدة', 'مهمتان'][today.kpis.unassigned] ?? `${today.kpis.unassigned} مهام`;
  await expect(card).toContainText(`${unassigned} بانتظار الإسناد لمطبخ`);
  await expect(card.getByRole('link', { name: 'عرض المهام' })).toHaveAttribute('href', /\/admin\/cooking$/);

  // A row's name is its link.
  await follow(page, row(page, 'المطابخ', 'مطبخ الدرعية').getByRole('link', { name: 'مطبخ الدرعية' }), /\/admin\/kitchens\/[^/]+$/);
  await h1(page, 'مطبخ الدرعية');
  await expect(page.getByRole('main').getByText('موقوف مؤقتًا').first()).toBeVisible();
});

test('a new kitchen: field errors, a taken name on its own field, then its page', async ({ page }) => {
  await page.goto('/admin/kitchens');
  await follow(page, page.getByRole('link', { name: 'إضافة مطبخ' }), /\/admin\/kitchens\/new$/);
  await h1(page, 'مطبخ جديد');
  await expect(page.getByText('احفظ المطبخ أولًا، ثم أضف مستخدميه.')).toBeVisible();

  const create = page.getByRole('button', { name: 'إضافة المطبخ' });
  await create.click();
  await toast(page, 'راجع الحقول المظللة.');
  await expect(page.getByLabel('اسم المطبخ (عربي)')).toHaveAccessibleDescription('الاسم بين 2 و80 حرفًا.');
  await expect(page.getByLabel('اسم المطبخ (إنجليزي)')).toHaveAccessibleDescription('الاسم بين 2 و80 حرفًا.');
  await expect(page.getByLabel('المدينة')).toHaveAccessibleDescription('المدينة بين 2 و60 حرفًا.');
  await expect(page.getByLabel('العنوان')).toHaveAccessibleDescription('العنوان بين 5 و200 حرفًا.');
  await expect(page.getByLabel('خط العرض')).toHaveAccessibleDescription('أدخل خط عرض وخط طول صحيحين داخل المملكة.');
  await expect(page.getByLabel('الأطباق في اليوم')).toHaveAccessibleDescription('السعة بين 1 و500 طبقًا في اليوم.');

  const tag = unique();
  await page.getByLabel('اسم المطبخ (عربي)').fill(`مطبخ الملقا ${tag}`);
  await page.getByLabel('اسم المطبخ (إنجليزي)').fill('Al Kharj Kitchen'); // a seeded kitchen's English name
  await page.getByLabel('المدينة').fill('الرياض');
  await page.getByLabel('العنوان').fill('طريق أنس بن مالك، حي الملقا');
  await page.getByLabel('خط العرض').fill('24.80');
  await page.getByLabel('خط الطول').fill('46.61');
  await page.getByLabel('الأطباق في اليوم').fill('٧٠');
  await expect(page.getByLabel('اسم المطبخ (عربي)')).not.toHaveAttribute('aria-invalid', 'true');
  await create.click();
  await expect(page.getByLabel('اسم المطبخ (إنجليزي)')).toHaveAccessibleDescription('هذا الاسم مستخدم لمطبخ آخر.');
  await expect(page.getByLabel('اسم المطبخ (عربي)')).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page).toHaveURL(/\/admin\/kitchens\/new$/);

  await page.getByLabel('اسم المطبخ (إنجليزي)').fill(`Malqa Kitchen ${tag}`);
  await create.click();
  await toast(page, `أُضيف مطبخ الملقا ${tag}.`);
  await expect(page).toHaveURL(/\/admin\/kitchens\/[0-9a-f-]{36}$/);
  await h1(page, `مطبخ الملقا ${tag}`);
  await expect(page.getByLabel('الأطباق في اليوم')).toHaveValue('70');
  await expect(page.getByRole('main').getByText('0 / 70 طبقًا')).toBeVisible();
  await expect(page.getByText('لا يوجد مستخدمون بعد')).toBeVisible();
});

test('editing a kitchen checks the capacity range; its users are added and deactivated', async ({ page }) => {
  const k = await newKitchen(page, unique());
  await page.goto(`/admin/kitchens/${k.id}`);
  await h1(page, k.name.ar);

  const capacity = page.getByLabel('الأطباق في اليوم');
  const save = page.getByRole('button', { name: 'حفظ التغييرات' });
  for (const bad of ['501', '0']) {
    await capacity.fill(bad);
    await save.click();
    await expect(capacity).toHaveAccessibleDescription('السعة بين 1 و500 طبقًا في اليوم.');
  }
  await capacity.fill('500');
  await save.click();
  await toast(page, `حُفظت تغييرات ${k.name.ar}.`);
  await expect(page.getByRole('main').getByText('0 / 500 طبق')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('الأطباق في اليوم')).toHaveValue('500');

  // Users: a phone active in another kitchen is refused on the phone field.
  await page.getByRole('button', { name: 'إضافة مستخدم' }).click();
  const add = page.getByRole('dialog', { name: 'إضافة مستخدم للمطبخ' });
  await add.getByRole('button', { name: 'إضافة مستخدم' }).click();
  await expect(add.getByLabel('الاسم')).toHaveAccessibleDescription('الاسم بين 2 و80 حرفًا.');
  await expect(add.getByLabel('رقم الجوال')).toHaveAccessibleDescription('أدخل رقم جوال سعودي صحيحًا يبدأ بـ 5.');
  await add.getByLabel('الاسم').fill('نورة السبيعي');
  await add.getByLabel('رقم الجوال').fill('551234567');
  await add.getByRole('button', { name: 'إضافة مستخدم' }).click();
  await expect(add.getByLabel('رقم الجوال')).toHaveAccessibleDescription('هذا الرقم نشط في مطبخ آخر. أوقفه هناك أولًا.');

  const phone = `5${unique().padStart(8, '7')}`;
  await add.getByLabel('رقم الجوال').fill(phone);
  await add.getByRole('button', { name: 'إضافة مستخدم' }).click();
  await toast(page, 'أُضيف نورة السبيعي.');
  await expect(add).toHaveCount(0);
  const user = row(page, 'مستخدمو المطبخ', 'نورة السبيعي');
  await expect(user).toContainText(`+966${phone.slice(0, 2)}•••${phone.slice(-4)}`);
  await expect(user).toContainText('نشط');
  await expect(user).toContainText('لم يسجّل الدخول بعد');
  const summary = page.getByRole('main').locator('dl');
  await expect(summary).toContainText('نورة السبيعي');

  await user.getByRole('button', { name: 'إيقاف' }).click();
  const confirm = page.getByRole('dialog', { name: 'إيقاف نورة السبيعي؟' });
  await expect(confirm).toContainText('سيُسجَّل خروجه من لوحة المطبخ فورًا');
  await confirm.getByRole('button', { name: 'إيقاف' }).click();
  await toast(page, 'أُوقف نورة السبيعي وانتهت جلساته.');
  await expect(user).toContainText('موقوف');
  await expect(user.getByRole('button', { name: 'تفعيل' })).toBeVisible();
  // No active user left: no supervisor.
  await expect(summary).not.toContainText('نورة السبيعي');
});

test('dishes: a new dish, a taken name, and an edit', async ({ page }) => {
  await page.goto('/admin/kitchens');
  await page.getByRole('tab', { name: 'الأطباق' }).click();
  const dishes = 'الطبق';
  // Arabic plurals in the serves column: «4 أشخاص», «15 شخصًا».
  await expect(row(page, dishes, 'مفطح')).toContainText('15 شخصًا');
  await expect(row(page, dishes, 'مندي لحم')).toContainText('4 أشخاص');
  await expect(row(page, dishes, 'مرقوق')).toContainText('غير نشط');

  await page.getByRole('button', { name: 'إضافة طبق' }).click();
  const dialog = page.getByRole('dialog', { name: 'طبق جديد' });
  await dialog.getByRole('button', { name: 'إضافة الطبق' }).click();
  await expect(dialog.getByLabel('اسم الطبق (عربي)')).toHaveAccessibleDescription('الاسم بين 2 و60 حرفًا.');
  await expect(dialog.getByLabel('يكفي (أشخاص)')).toHaveAccessibleDescription('عدد الأشخاص بين 1 و200.');

  const tag = unique();
  await dialog.getByLabel('اسم الطبق (عربي)').fill('مندي لحم');
  await dialog.getByLabel('اسم الطبق (إنجليزي)').fill(`Test dish ${tag}`);
  await dialog.getByLabel('يكفي (أشخاص)').fill('6');
  await dialog.getByLabel('التكلفة (ر.س)').fill('95.50');
  await dialog.getByRole('button', { name: 'إضافة الطبق' }).click();
  await expect(dialog.getByLabel('اسم الطبق (عربي)')).toHaveAccessibleDescription('هذا الاسم مستخدم لطبق آخر.');
  await expect(dialog.getByLabel('اسم الطبق (إنجليزي)')).not.toHaveAttribute('aria-invalid', 'true');

  const name = `طبق اختبار ${tag}`;
  await dialog.getByLabel('اسم الطبق (عربي)').fill(name);
  await dialog.getByRole('button', { name: 'إضافة الطبق' }).click();
  await toast(page, `أُضيف ${name}.`);
  const created = row(page, dishes, name);
  await expect(created).toContainText('6 أشخاص');
  await expect(created).toContainText('لا مطابخ');
  await expect(created).toContainText('نشط');

  // A dish row opens its edit dialog (there is no dish page to link to).
  const edit = page.getByRole('dialog', { name: 'تعديل الطبق' });
  await expect(async () => {
    await created.getByRole('cell').nth(2).click({ timeout: 2_000 });
    await expect(edit).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  await expect(edit.getByLabel('اسم الطبق (عربي)')).toHaveValue(name);
  await edit.getByLabel('يكفي (أشخاص)').fill('12');
  await edit.getByRole('switch', { name: 'الطبق نشط' }).click();
  await edit.getByRole('button', { name: 'حفظ' }).click();
  await toast(page, `حُفظ ${name}.`);
  await expect(created).toContainText('12 شخصًا');
  await expect(created).toContainText('غير نشط');
});
