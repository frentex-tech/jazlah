import type { Schemas } from '../src/api/client';
import { clientSettings } from './fixtures';
import { error, expect, signInAs, test } from './stub';
import { pick, pickDate } from '../e2e/pickers';

// NOT-DSH-1 (#106) on the real build: GET/POST /v1/admin/campaigns, GET/PATCH/DELETE …/{id}, POST …/{id}/send and
// …/{id}/cancel, POST …/audience-preview. Behind features.campaigns.

const ID = 'ca000000-0000-4000-8000-000000000001';
const campaign = (over: Partial<Schemas['CampaignResponseDto']> = {}): Schemas['CampaignResponseDto'] => ({
  id: ID, titleAr: 'عروض نهاية الأسبوع', titleEn: 'Weekend offers', bodyAr: 'خصم 10% هذا الأسبوع.', bodyEn: '10% off this week.',
  segment: { kind: 'all', days: null, tier: null, city: null }, link: null, status: 'draft', scheduledAt: null, sentAt: null,
  stats: { targeted: 0, sent: 0, failed: 0, readCount: 0, skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 } }, createdAt: '2026-12-19T07:00:00.000Z', ...over,
});

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { campaigns: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  // The link picker's targets (QA G-5): a category to pick, the saved one named by id.
  api.on('get', '/v1/admin/cms/link-targets', 200, { items: [{ id: '0f0f0f0f-7777-4777-8777-000000000001', name: { ar: 'الأغنام', en: 'Sheep' }, vendorName: null }] });
  api.on('post', '/v1/admin/campaigns/audience-preview', 200, ({ body }) => ({ count: body.segment.kind === 'ordered_within_days' ? 512 : 1284 }));
});

test('the list reads the page and shows the counts of a sent campaign', async ({ page, api }) => {
  api.on('get', '/v1/admin/campaigns', 200, { items: [campaign({ status: 'sent', sentAt: '2026-12-18T07:00:00.000Z', stats: { targeted: 1284, sent: 1270, failed: 14, readCount: 642, skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 } } })], nextCursor: null });
  await page.goto('/admin/marketing/campaigns');
  await expect(page.getByRole('row').filter({ hasText: 'عروض نهاية الأسبوع' })).toContainText('وصلت 1270 من 1284 · قرأها 642');
  expect(api.callsTo('get', '/v1/admin/campaigns')[0]?.query.toString()).toBe('');
});

test('a new campaign: CreateCampaignDto with only its segment field, the live count, then send now', async ({ page, api }) => {
  api.on('post', '/v1/admin/campaigns', 201, ({ body }) => campaign({ ...body, link: body.link ?? null, segment: { kind: body.segment.kind, days: body.segment.days ?? null, tier: null, city: null } }));
  // As the API answers: `targeted` is 0 until sending starts (#1129), so the toast names the form's estimate.
  api.on('post', '/v1/admin/campaigns/{id}/send', 200, ({ body }) => campaign({ status: 'scheduled', scheduledAt: body.scheduledAt ?? null }));
  api.on('get', '/v1/admin/campaigns/{id}', 200, campaign({ status: 'scheduled', scheduledAt: '2027-01-05T07:00:00.000Z', stats: { targeted: 512, sent: 0, failed: 0, readCount: 0, skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 } } }));
  await page.goto('/admin/marketing/campaigns/new');
  await page.getByLabel('عنوان الإشعار (عربي)').fill('عروض نهاية الأسبوع');
  await page.getByLabel('عنوان الإشعار (إنجليزي)').fill('Weekend offers');
  await page.getByLabel('نص الرسالة (عربي)').fill('خصم 10% هذا الأسبوع.');
  await page.getByLabel('نص الرسالة (إنجليزي)').fill('10% off this week.');
  await pick(page.getByLabel('الجمهور المستهدف'), 'ordered_within_days');
  await page.getByLabel('عدد الأيام').fill('90');
  await expect(page.getByText('512 عميلًا', { exact: true })).toBeVisible();
  expect(api.callsTo('post', '/v1/admin/campaigns/audience-preview').at(-1)?.body).toEqual({ segment: { kind: 'ordered_within_days', days: 90 } });

  await page.getByRole('button', { name: 'إرسال الحملة' }).click();
  // Sending now asks first (#1133): «رجوع» calls nothing at all, «إرسال الآن» saves and sends.
  const ask = page.getByRole('dialog', { name: 'إرسال الحملة الآن؟' });
  await expect(ask).toContainText('ستصل الحملة فورًا إلى 512 عميلًا');
  await ask.getByRole('button', { name: 'رجوع' }).click();
  await expect(ask).toBeHidden();
  expect(api.callsTo('post', '/v1/admin/campaigns')).toHaveLength(0);
  expect(api.callsTo('post', `/v1/admin/campaigns/${ID}/send`)).toHaveLength(0);
  await page.getByRole('button', { name: 'إرسال الحملة' }).click();
  await ask.getByRole('button', { name: 'إرسال الآن' }).click();
  await expect(page.getByRole('status').getByText(/إلى 512 عميلًا$/).last()).toBeVisible();
  expect(api.callsTo('post', '/v1/admin/campaigns').at(-1)?.body).toEqual({
    titleAr: 'عروض نهاية الأسبوع', titleEn: 'Weekend offers', bodyAr: 'خصم 10% هذا الأسبوع.', bodyEn: '10% off this week.',
    segment: { kind: 'ordered_within_days', days: 90 }, link: null,
  });
  expect(api.callsTo('post', `/v1/admin/campaigns/${ID}/send`).at(-1)?.body).toEqual({}); // now
});

test('an audience of 0 customers warns and turns sending and scheduling off (QA U-9)', async ({ page, api }) => {
  api.on('post', '/v1/admin/campaigns/audience-preview', 200, ({ body }) => ({ count: body.segment.kind === 'ordered_within_days' ? 0 : 1284 }));
  await page.goto('/admin/marketing/campaigns/new');
  await pick(page.getByLabel('الجمهور المستهدف'), 'ordered_within_days');
  await page.getByLabel('عدد الأيام').fill('90');
  await expect(page.getByText('لا يصل هذا الجمهور إلى أي عميل. غيّر الفئة قبل الإرسال أو الجدولة.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'إرسال الحملة' })).toBeDisabled();
  await pick(page.getByLabel('الجمهور المستهدف'), 'all');
  await expect(page.getByRole('button', { name: 'إرسال الحملة' })).toBeEnabled();
  await expect(page.getByText('لا يصل هذا الجمهور إلى أي عميل.', { exact: false })).toHaveCount(0);
});

test('a draft: PATCH with link null, VALIDATION_FAILED on its field, DELETE', async ({ page, api }) => {
  api.on('get', '/v1/admin/campaigns/{id}', 200, campaign({ link: { kind: 'category', id: '0f0f0f0f-7777-4777-8777-000000000001' } }));
  api.on('patch', '/v1/admin/campaigns/{id}', 400, error('VALIDATION_FAILED', [{ field: 'titleEn', constraints: ['maxLength'] }]));
  await page.goto(`/admin/marketing/campaigns/${ID}`);
  await expect(page.getByLabel('قسم', { exact: true })).toHaveText('الأغنام'); // the saved link, named (QA G-5)
  await pick(page.getByLabel('يفتح عند الضغط'), '');
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
  await expect(page.getByText('العنوان 60 حرفًا كحد أقصى')).toBeVisible();
  expect((api.callsTo('patch', `/v1/admin/campaigns/${ID}`).at(-1)?.body as { link: unknown }).link).toBeNull();

  api.on('delete', '/v1/admin/campaigns/{id}', 204, null);
  api.on('get', '/v1/admin/campaigns', 200, { items: [], nextCursor: null });
  await page.getByRole('button', { name: 'حذف المسودة' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'حذف المسودة' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'الحملات' })).toBeVisible();
  expect(api.callsTo('delete', `/v1/admin/campaigns/${ID}`)).toHaveLength(1);
});

test('CAMPAIGN_CANCELLED and CAMPAIGN_ALREADY_SENT say where the campaign is, then reload it; unreachable is shown (#650)', async ({ page, api }) => {
  const scheduled = campaign({ status: 'scheduled', scheduledAt: '2027-01-05T07:00:00.000Z', stats: { targeted: 512, sent: 0, failed: 0, readCount: 0, skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 } } });
  api.on('get', '/v1/admin/campaigns/{id}', 200, scheduled);
  api.on('post', '/v1/admin/campaigns/{id}/cancel', 409, error('CAMPAIGN_CANCELLED'));
  await page.goto(`/admin/marketing/campaigns/${ID}`);
  await page.getByRole('button', { name: 'إلغاء الجدولة' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'إلغاء الجدولة' }).click();
  await expect(page.getByRole('status').getByText('الحملة ملغاة، حدّثنا الصفحة').last()).toBeVisible();

  api.on('post', '/v1/admin/campaigns/{id}/cancel', 409, error('CAMPAIGN_ALREADY_SENT'));
  api.on('get', '/v1/admin/campaigns/{id}', 200, campaign({ status: 'sent', sentAt: '2026-12-20T07:00:00.000Z', stats: { targeted: 512, sent: 509, failed: 0, readCount: 0, skipped: { dailyCap: 0, noConsent: 0, unreachable: 3 } } }));
  await page.getByRole('button', { name: 'إلغاء الجدولة' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'إلغاء الجدولة' }).click();
  await expect(page.getByRole('status').getByText('أُرسلت الحملة بالفعل، حدّثنا الصفحة').last()).toBeVisible();
  await expect(page.getByText(/^غير متاح للإرسال: 3 عملاء/)).toBeVisible();
});

test('a scheduled campaign is cancelled; CAMPAIGN_NOT_CANCELLABLE reloads it', async ({ page, api }) => {
  api.on('get', '/v1/admin/campaigns/{id}', 200, campaign({ status: 'scheduled', scheduledAt: '2027-01-05T07:00:00.000Z', stats: { targeted: 512, sent: 0, failed: 0, readCount: 0, skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 } } }));
  api.on('post', '/v1/admin/campaigns/{id}/cancel', 409, error('CAMPAIGN_NOT_CANCELLABLE'));
  await page.goto(`/admin/marketing/campaigns/${ID}`);
  await page.getByRole('button', { name: 'إلغاء الجدولة' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'إلغاء الجدولة' }).click();
  await expect(page.getByRole('status').getByText('تغيّرت حالة الحملة، حدّثنا الصفحة').last()).toBeVisible();
  await expect.poll(() => api.callsTo('get', `/v1/admin/campaigns/${ID}`).length).toBeGreaterThanOrEqual(2);

  api.on('post', '/v1/admin/campaigns/{id}/cancel', 200, campaign({ status: 'cancelled', scheduledAt: '2027-01-05T07:00:00.000Z' }));
  await page.getByRole('button', { name: 'إلغاء الجدولة' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'إلغاء الجدولة' }).click();
  await expect(page.getByRole('main')).toContainText('ملغاة');
});

test('a draft saved with a send time keeps it, and its send carries scheduledAt (#1131)', async ({ page, api }) => {
  api.on('post', '/v1/admin/campaigns', 201, ({ body }) => campaign({ ...body, link: body.link ?? null, segment: { kind: body.segment.kind, days: null, tier: null, city: null } }));
  api.on('get', '/v1/admin/campaigns/{id}', 200, campaign()); // a draft: the API holds no time for it
  api.on('patch', '/v1/admin/campaigns/{id}', 200, ({ body }) => campaign({ ...body, link: body.link ?? null, segment: { kind: 'all', days: null, tier: null, city: null } })); // the send saves first
  api.on('post', '/v1/admin/campaigns/{id}/send', 200, ({ body }) => campaign({ status: 'scheduled', scheduledAt: body.scheduledAt ?? null }));
  await page.goto('/admin/marketing/campaigns/new');
  await page.getByLabel('عنوان الإشعار (عربي)').fill('عروض نهاية الأسبوع');
  await page.getByLabel('عنوان الإشعار (إنجليزي)').fill('Weekend offers');
  await page.getByLabel('نص الرسالة (عربي)').fill('خصم 10% هذا الأسبوع.');
  await page.getByLabel('نص الرسالة (إنجليزي)').fill('10% off this week.');
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date(Date.now() + 86_400_000)); // tomorrow
  await pickDate(page.getByLabel('موعد الإرسال'), day);
  await page.getByLabel('الوقت').fill('10:00');
  await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/marketing/campaigns/${ID}\\?at=`));
  expect(api.callsTo('post', '/v1/admin/campaigns').at(-1)?.body).not.toHaveProperty('scheduledAt'); // CreateCampaignDto has none

  await expect(page.getByLabel('الوقت')).toHaveValue('10:00'); // kept over the save
  await expect(page.getByText('1,284 عميلًا', { exact: true })).toBeVisible(); // the estimate, before sending
  await page.getByRole('button', { name: 'جدولة الحملة' }).click();
  await expect(page.getByRole('status').getByText('تمت جدولة الحملة إلى 1284 عميلًا').last()).toBeVisible();
  expect(api.callsTo('post', `/v1/admin/campaigns/${ID}/send`).at(-1)?.body).toEqual({ scheduledAt: `${day}T07:00:00.000Z` }); // 10:00 Riyadh
});
