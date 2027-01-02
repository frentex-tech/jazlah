import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick, pickDate } from './pickers';

// NOT-DSH-1 (#106) on the mocks (src/features/campaigns/backend.mock.ts): the `campaigns` flag, the composer with its live
// audience count, schedule (and the quiet-hours note), send now, cancel and delete. The flag is turned off after each test.

async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ campaigns: v }) })).ok, on);
}
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const tomorrow = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date(Date.now() + 86_400_000));

async function compose(page: Page, title: string) {
  await page.getByLabel('عنوان الإشعار (عربي)').fill(title);
  await page.getByLabel('عنوان الإشعار (إنجليزي)').fill('Weekend offers');
  await page.getByLabel('نص الرسالة (عربي)').fill('خصم 10% على اللحوم الطازجة هذا الأسبوع.');
  await page.getByLabel('نص الرسالة (إنجليزي)').fill('10% off fresh meat this week.');
}

test.afterEach(async ({ page }) => {
  await flag(page, false);
});

test('hidden while the flag is off', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/marketing/coupons');
  await expect(page.getByRole('navigation', { name: 'صفحات التسويق' })).toHaveCount(0);
  await page.goto('/admin/marketing/campaigns');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
});

test('compose with a live count, schedule, then cancel the schedule', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/marketing/coupons');
  await follow(page, page.getByRole('navigation', { name: 'صفحات التسويق' }).getByRole('link', { name: 'الحملات' }), /\/admin\/marketing\/campaigns$/);
  await expect(page.getByText('إيقاف ميزة الحملات من الإعدادات يوقف الإرسال، والحملات المجدولة تنتظر حتى تعاد الميزة.')).toBeVisible();
  const sent = page.getByRole('row').filter({ hasText: 'عروض الأضحى المبكرة' });
  await expect(sent).toContainText('أُرسلت');
  await expect(sent).toContainText('وصلت 1270 من 1284 · قرأها 642');

  await follow(page, page.getByRole('link', { name: 'حملة جديدة' }).first(), /\/admin\/marketing\/campaigns\/new$/);
  await expect(page.getByText('سيصل إلى 1,284 عميلًا وافقوا على الإشعارات التسويقية.')).toBeVisible();
  await expect(page.getByText(/فقط لمن وافقوا على الرسائل التسويقية، وبحد إعلان واحد للعميل في اليوم/)).toBeVisible();
  await page.getByRole('button', { name: 'إرسال الحملة' }).click();
  await expect(page.getByText('هذا الحقل مطلوب').first()).toBeVisible();

  await compose(page, 'عروض نهاية الأسبوع');
  await pick(page.getByLabel('الجمهور المستهدف'), 'ordered_within_days');
  await page.getByLabel('عدد الأيام').fill('400');
  await page.getByRole('button', { name: 'إرسال الحملة' }).click();
  await expect(page.getByText('من 1 إلى 365 يومًا')).toBeVisible();
  await page.getByLabel('عدد الأيام').fill('90');
  await expect(page.getByText('480 عميلًا', { exact: true })).toBeVisible(); // the live count
  await expect(page.getByRole('complementary', { name: 'معاينة الإشعار' })).toContainText('عروض نهاية الأسبوع');

  await pickDate(page.getByLabel('موعد الإرسال'), tomorrow());
  await page.getByLabel('الوقت').fill('23:30');
  await expect(page.getByText('هذا الموعد في ساعات الهدوء (من 11:00 م إلى 9:00 ص)، وسيُرسل الإعلان الساعة 9:00 ص.')).toBeVisible();
  await page.getByLabel('الوقت').fill('10:00');
  await page.getByRole('button', { name: 'جدولة الحملة' }).click();
  await toast(page, 'تمت جدولة الحملة إلى 480 عميلًا');
  await expect(page).toHaveURL(/\/admin\/marketing\/campaigns\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('main')).toContainText('مجدولة');
  await expect(page.getByRole('region', { name: 'المستهدفون' })).toContainText(/المستهدفون0$/); // taken when sending starts (#1129)

  await page.getByRole('button', { name: 'إلغاء الجدولة' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'إلغاء الجدولة' }).click();
  await toast(page, 'أُلغيت الحملة');
  await expect(page.getByRole('main')).toContainText('ملغاة');
});

test('a draft is saved, sent, and another draft deleted', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/marketing/campaigns/new');
  await compose(page, 'مسودة للإرسال');
  await pick(page.getByLabel('يفتح عند الضغط'), 'category');
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
  await expect(page.getByText('اختر المنتج أو القسم')).toBeVisible();
  await pick(page.getByLabel('قسم', { exact: true }), { label: 'الأغنام' });
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
  await toast(page, 'حُفظت المسودة');
  await expect(page).toHaveURL(/\/admin\/marketing\/campaigns\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel('عنوان الإشعار (عربي)')).toHaveValue('مسودة للإرسال');
  await expect(page.getByText('سيصل إلى 1,284 عميلًا وافقوا على الإشعارات التسويقية.')).toBeVisible(); // the estimate the toast names
  await page.getByRole('button', { name: 'إرسال الحملة' }).click();
  // Sending now asks first (#1133): «رجوع» leaves it a draft, «إرسال الآن» sends.
  const ask = page.getByRole('dialog', { name: 'إرسال الحملة الآن؟' });
  await expect(ask).toContainText('ستصل الحملة فورًا إلى 1,284 عميلًا، ولا يمكن التراجع بعد الإرسال.');
  await ask.getByRole('button', { name: 'رجوع' }).click();
  await expect(ask).toBeHidden();
  await expect(page.getByRole('button', { name: 'حفظ كمسودة' })).toBeVisible(); // still the composer: nothing sent
  await page.getByRole('button', { name: 'إرسال الحملة' }).click();
  await ask.getByRole('button', { name: 'إرسال الآن' }).click();
  await expect(ask).toBeHidden();
  // Sent at once, or held until 09:00 when the run falls in the quiet hours (23:00–09:00 Riyadh).
  await expect(page.getByRole('status').getByText(/^(أُرسلت الحملة|تمت جدولة الحملة) إلى 1284 عميلًا$/).last()).toBeVisible();
  // Sent: the audience taken; held until 09:00: 0 until sending starts (#1129).
  await expect(page.getByRole('region', { name: 'المستهدفون' })).toContainText(/المستهدفون(1,284|0)$/);

  await page.goto('/admin/marketing/campaigns/new');
  await compose(page, 'مسودة للحذف');
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
  await toast(page, 'حُفظت المسودة');
  await page.getByRole('button', { name: 'حذف المسودة' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'حذف المسودة' }).click();
  await toast(page, 'حُذفت المسودة');
  await expect(page.getByRole('heading', { level: 1, name: 'الحملات' })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'مسودة للحذف' })).toHaveCount(0);
});

test('«حفظ كمسودة» keeps the chosen send time: the button still schedules, after a reload and a second save too (#1131)', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/marketing/campaigns/new');
  await compose(page, 'مسودة بموعد');
  await pickDate(page.getByLabel('موعد الإرسال'), tomorrow());
  await page.getByLabel('الوقت').fill('10:00');
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
  // The API keeps no time on a draft: the toast says so, and the form keeps it.
  await toast(page, 'حُفظت المسودة. المسودة لا تحفظ موعد الإرسال: يبقى في النموذج، واضغط «جدولة الحملة» لتثبيته.');
  await expect(page).toHaveURL(/\/admin\/marketing\/campaigns\/[0-9a-f-]{36}\?at=/);
  const kept = async () => {
    await expect(page.getByLabel('عنوان الإشعار (عربي)')).toHaveValue('مسودة بموعد');
    await expect(page.getByLabel('الوقت')).toHaveValue('10:00');
    await expect(page.getByRole('button', { name: 'جدولة الحملة' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'إرسال الحملة' })).toHaveCount(0);
  };
  await kept();
  await page.reload();
  await kept();
  await page.getByLabel('عنوان الإشعار (عربي)').fill('مسودة بموعد ٢');
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click(); // an existing draft: PATCH, the time still kept
  await toast(page, 'حُفظت المسودة. المسودة لا تحفظ موعد الإرسال: يبقى في النموذج، واضغط «جدولة الحملة» لتثبيته.');
  await expect(page.getByLabel('الوقت')).toHaveValue('10:00');

  await expect(page.getByText('سيصل إلى 1,284 عميلًا وافقوا على الإشعارات التسويقية.')).toBeVisible(); // the estimate the toast names
  await page.getByRole('button', { name: 'جدولة الحملة' }).click();
  await toast(page, 'تمت جدولة الحملة إلى 1284 عميلًا');
  await expect(page.getByRole('main')).toContainText('مجدولة'); // scheduled at the kept time, not sent at once
  await expect(page.getByRole('main')).toContainText('10:00 ص');
});
