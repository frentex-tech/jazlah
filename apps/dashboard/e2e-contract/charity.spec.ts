import type { Schemas } from '../src/api/client';
import { clientSettings } from './fixtures';
import { expect, signInAs, test } from './stub';
import { pick } from '../e2e/pickers';

// Sahm Al-Khair admin (#180) on the real build: GET/POST /v1/admin/charity/sacrifices, GET /v1/admin/charity/report,
// GET /v1/public/charity/sacrifices/{id} (no admin read of one batch) and GET …/{id}/contributions. The execute body
// (ExecuteCharitySacrificeDto) is typed by the generated client; its flow needs real uploads and is in e2e/charity.spec.ts.

const ID = '50505050-1111-4111-8111-000000000001';
const batch = (over: Partial<Schemas['CharitySacrificeResponseDto']> = {}): Schemas['CharitySacrificeResponseDto'] => ({
  id: ID, number: 124, animal: 'camel', status: 'open', totalShares: 7, remainingShares: 2, maxSharesPerContribution: 7, priceHalalasPerShare: 85000,
  executedAt: null, slaughteredAt: null, distributionArea: null, familiesServed: null, proof: [], createdAt: '2026-12-15T09:00:00.000Z', ...over,
});
const report: Schemas['CharityReportResponseDto'] = { contributionsCount: 40, sharesSold: 412, amountHalalas: 35_020_000, contributorsCount: 1240, sacrificesExecuted: 86, sacrificesFull: 2, sacrificesOpen: 3 };

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { charity: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  api.on('get', '/v1/admin/charity/report', 200, report);
});

test('the batches read by status with the contract query, and the month report fills the figures', async ({ page, api }) => {
  api.on('get', '/v1/admin/charity/sacrifices', 200, { items: [batch()], nextCursor: null });
  await page.goto('/admin/charity');
  await expect(page.getByRole('row').filter({ hasText: 'الدفعة 124' })).toContainText('5 من 7');
  await expect(page.getByRole('region', { name: 'أسهم مباعة هذا الشهر' })).toContainText('412');
  await expect(page.getByRole('tab', { name: /مفتوحة/ })).toContainText('3');
  expect(api.callsTo('get', '/v1/admin/charity/sacrifices')[0]?.query.toString()).toBe('status=open');
  const q = api.callsTo('get', '/v1/admin/charity/report')[0]?.query;
  expect(q?.get('from')).toMatch(/^\d{4}-\d{2}-01$/);
  expect(q?.get('to')).toMatch(/^\d{4}-\d{2}-(28|29|30|31)$/);

  await page.getByRole('tab', { name: /بانتظار الذبح/ }).click();
  await expect.poll(() => api.callsTo('get', '/v1/admin/charity/sacrifices').at(-1)?.query.toString()).toBe('status=full');
});

test('a new batch sends CreateCharitySacrificeDto in halalas', async ({ page, api }) => {
  api.on('get', '/v1/admin/charity/sacrifices', 200, { items: [batch()], nextCursor: null });
  api.on('post', '/v1/admin/charity/sacrifices', 201, batch({ id: '50505050-1111-4111-8111-000000000002', number: 126, animal: 'cow', remainingShares: 7, priceHalalasPerShare: 45000 }));
  await page.goto('/admin/charity');
  await page.getByRole('button', { name: 'فتح دفعة جديدة' }).click();
  const dialog = page.getByRole('dialog', { name: 'فتح دفعة جديدة' });
  await pick(dialog.getByRole('combobox', { name: 'نوع الذبيحة' }), 'cow');
  await dialog.getByLabel('سعر السهم (ر.س)').fill('450');
  await dialog.getByRole('button', { name: 'فتح الدفعة' }).click();
  await expect(page.getByRole('status').getByText('فُتحت الدفعة 126').last()).toBeVisible();
  expect(api.callsTo('post', '/v1/admin/charity/sacrifices').at(-1)?.body).toEqual({ animal: 'cow', totalShares: 7, priceHalalasPerShare: 45000 });
});

test('a batch reads the public batch and its contributions', async ({ page, api }) => {
  api.on('get', '/v1/public/charity/sacrifices/{id}', 200, batch({ status: 'executed', remainingShares: 0, executedAt: '2026-12-17T07:00:00.000Z', proof: [{ kind: 'photo', url: 'http://localhost:9002/proof.jpg' }] }));
  api.on('get', '/v1/admin/charity/sacrifices/{id}/contributions', 200, {
    items: [{ id: '50505050-2222-4222-8222-000000000001', customerId: '50505050-3333-4333-8333-000000000001', customerName: 'هند القرني', shares: 2, amountHalalas: 170000, intention: 'on_behalf', onBehalfOf: 'والدتي', status: 'paid', paidAt: '2026-12-15T09:00:00.000Z', createdAt: '2026-12-15T09:00:00.000Z' }],
    nextCursor: null,
  });
  await page.goto(`/admin/charity/${ID}`);
  await expect(page.getByRole('heading', { level: 1, name: 'الدفعة 124' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'المساهمات' })).toContainText('عن والدتي');
  await expect(page.getByText('حاشي · 7 أسهم · مساهم واحد')).toBeVisible();
  await expect(page.getByRole('img', { name: 'صورة التوثيق 1' })).toBeVisible();
  // No slaughter day recorded: the execution time is not called a slaughter (QA U-11).
  await expect(page.getByRole('complementary')).toContainText('تم التنفيذ');
  await expect(page.getByRole('complementary')).not.toContainText('ذُبحت');
  expect(api.callsTo('get', `/v1/admin/charity/sacrifices/${ID}/contributions`)[0]?.query.toString()).toBe('limit=50');

});

test('an executed batch shows its slaughter day, distribution area and families served', async ({ page, api }) => {
  api.on('get', '/v1/public/charity/sacrifices/{id}', 200, batch({ status: 'executed', remainingShares: 0, executedAt: '2026-12-17T07:00:00.000Z', slaughteredAt: '2026-12-16', distributionArea: { ar: 'حي النسيم', en: 'Al Naseem' }, familiesServed: 12, proof: [{ kind: 'photo', url: 'http://localhost:9002/proof.jpg' }] }));
  api.on('get', '/v1/admin/charity/sacrifices/{id}/contributions', 200, { items: [], nextCursor: null });
  await page.goto(`/admin/charity/${ID}`);
  const card = page.getByRole('complementary');
  await expect(card).toContainText('الذبح: 16 ديسمبر 2026');
  await expect(card).toContainText('التوزيع: حي النسيم');
  await expect(card).toContainText('الأسر المستفيدة: 12');
});
