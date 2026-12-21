import type { Schemas } from '../src/api/client';
import { adminMe, clientSettings } from './fixtures';
import { expect, signInAs, test } from './stub';
import { pick } from '../e2e/pickers';

// CAN-DSH-1 (#93) on the real build: GET /v1/admin/complaints, GET/PATCH …/{id}, POST …/{id}/resolve, …/assign, and
// the customer wallet: GET /v1/admin/customers/{id}/wallet, …/transactions, POST …/adjustments.

const ID = '30303030-1111-4111-8111-000000000001';
const CUSTOMER = '30303030-2222-4222-8222-000000000001';
const complaint = (over: Partial<Schemas['AdminComplaintResponseDto']> = {}): Schemas['AdminComplaintResponseDto'] => ({
  id: ID, number: 'C-3021', reason: 'product_quality', priority: 'normal', status: 'pending', text: 'اللحم غير طازج', photoUrls: [],
  customer: { id: CUSTOMER, name: 'منيرة الشمري', phone: '+966*******78' },
  order: { id: '30303030-3333-4333-8333-000000000001', number: '10479', vendorId: '30303030-4444-4444-8444-000000000001', vendorName: 'أسواق الراعي', totalHalalas: 43000, refundableHalalas: 40000 },
  assignee: null, replyToCustomer: null, note: null, refundHalalas: 0, refundDestination: null, createdAt: '2026-12-18T09:00:00.000Z', resolvedAt: null, resolvedBy: null, ...over,
});
/** After `…/{id}`: the stub answers from the newest route first, and `{id}` matches «assignees» too. */
const assignees = (api: { on: (m: 'get', p: '/v1/admin/complaints/assignees', s: 200, r: { id: string; name: string }[]) => void }) => api.on('get', '/v1/admin/complaints/assignees', 200, [{ id: staff.id, name: staff.name }]);
const staff = { id: '30303030-5555-4555-8555-000000000001', name: 'ليلى الغامدي', phone: '+966*******11', role: { id: '30303030-6666-4666-8666-000000000001', name: { ar: 'دعم', en: 'Support' } }, lastSignInAt: null, isActive: true };

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { complaints: true, wallet: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  api.on('get', '/v1/admin/vendors', 200, { items: [], nextCursor: null });
});

test('the queue reads pending complaints with the contract query', async ({ page, api }) => {
  api.on('get', '/v1/admin/complaints', 200, { items: [complaint()], nextCursor: null });
  await page.goto('/admin/complaints');
  await expect(page.getByRole('row').filter({ hasText: '#C-3021' })).toContainText('جودة المنتج');
  expect(api.callsTo('get', '/v1/admin/complaints')[0]?.query.toString()).toBe('status=pending');
});

test('resolve sends ResolveComplaintDto up to the refundable amount; assign and escalate use their routes', async ({ page, api }) => {
  api.on('get', '/v1/admin/complaints/{id}', 200, complaint());
  assignees(api);
  api.on('post', '/v1/admin/complaints/{id}/assign', 200, complaint({ assignee: { id: staff.id, name: staff.name } }));
  api.on('patch', '/v1/admin/complaints/{id}', 200, complaint({ priority: 'urgent' }));
  api.on('post', '/v1/admin/complaints/{id}/resolve', 200, complaint({ status: 'resolved', refundHalalas: 40000, refundDestination: 'wallet', replyToCustomer: 'نعتذر عن ذلك', resolvedAt: '2026-12-18T10:00:00.000Z' }));
  await page.goto(`/admin/complaints/${ID}`);
  await pick(page.getByRole('combobox', { name: 'المسؤول' }), { label: 'ليلى الغامدي' });
  await expect.poll(() => api.callsTo('post', `/v1/admin/complaints/${ID}/assign`).at(-1)?.body).toEqual({ staffUserId: staff.id });
  expect(api.callsTo('get', '/v1/admin/complaints/assignees')).toHaveLength(1);
  await page.getByRole('button', { name: 'تصعيد' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'تصعيد' }).click();
  await expect.poll(() => api.callsTo('patch', `/v1/admin/complaints/${ID}`).at(-1)?.body).toEqual({ priority: 'urgent' });
  await expect(page.getByRole('dialog')).toHaveCount(0); // the escalation answer is in before the next dialog opens

  await page.getByLabel('نص الرد').fill('نعتذر عن ذلك');
  await page.getByRole('button', { name: 'استرجاع 400.00 ر.س' }).click();
  const dialog = page.getByRole('dialog', { name: 'استرجاع المبلغ' });
  await pick(dialog.getByRole('combobox', { name: 'وجهة الاسترجاع' }), 'wallet');
  await dialog.getByRole('button', { name: 'استرجاع' }).click();
  await expect(page.getByRole('heading', { name: 'تم الحل: استرجاع 400.00 ر.س' })).toBeVisible();
  expect(api.callsTo('post', `/v1/admin/complaints/${ID}/resolve`).at(-1)?.body).toEqual({ refundHalalas: 40000, destination: 'wallet', replyToCustomer: 'نعتذر عن ذلك' });
});

test('an admin with complaints but not staff gets the assignee picker from GET /v1/admin/complaints/assignees (QA U-22, #689)', async ({ page, api }) => {
  api.on('get', '/v1/admin/me', 200, adminMe({ isOwner: false, permissions: ['complaints'] }));
  api.on('get', '/v1/admin/complaints/{id}', 200, complaint());
  assignees(api);
  api.on('post', '/v1/admin/complaints/{id}/assign', 200, complaint({ assignee: { id: staff.id, name: staff.name } }));
  await page.goto(`/admin/complaints/${ID}`);
  await pick(page.getByRole('combobox', { name: 'المسؤول' }), { label: 'ليلى الغامدي' });
  await expect.poll(() => api.callsTo('post', `/v1/admin/complaints/${ID}/assign`).at(-1)?.body).toEqual({ staffUserId: staff.id });
  expect(api.callsTo('get', '/v1/admin/staff')).toHaveLength(0);
});

test('nothing refundable: both refund buttons are disabled (QA U-2)', async ({ page, api }) => {
  api.on('get', '/v1/admin/complaints/{id}', 200, complaint({ order: { ...complaint().order, refundableHalalas: 0 } }));
  await page.goto(`/admin/complaints/${ID}`);
  await expect(page.getByRole('button', { name: 'استرجاع المبلغ' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'استرجاع 0.00 ر.س' })).toBeDisabled();
});

test('the wallet reads balance and history, and an adjustment sends AdjustWalletDto', async ({ page, api }) => {
  api.on('get', '/v1/admin/customers/{id}/wallet', 200, { balanceHalalas: 5000 });
  api.on('get', '/v1/admin/customers/{id}/wallet/transactions', 200, {
    items: [{ id: '30303030-7777-4777-8777-000000000001', kind: 'admin_credit', amountHalalas: 5000, balanceAfterHalalas: 5000, orderId: null, note: 'تعويض', createdAt: '2026-12-18T09:00:00.000Z' }],
    nextCursor: null,
  });
  api.on('post', '/v1/admin/customers/{id}/wallet/adjustments', 201, { balanceHalalas: 7500 });
  await page.goto(`/admin/customers/${CUSTOMER}/wallet`);
  await expect(page.getByRole('region', { name: 'الرصيد الحالي' })).toContainText('50.00 ر.س');
  await expect(page.getByText('تعويض')).toBeVisible();
  await page.getByRole('button', { name: 'تعديل الرصيد' }).click();
  const d = page.getByRole('dialog', { name: 'تعديل رصيد المحفظة' });
  // A wrong number is named as wrong, not as missing (QA U-12).
  await d.getByLabel('المبلغ (ر.س)').fill('1,0');
  await d.getByLabel('السبب').fill('تعويض إضافي');
  await d.getByRole('button', { name: 'إضافة' }).click();
  await expect(d.getByText('المبلغ غير صحيح.')).toBeVisible();
  await d.getByLabel('المبلغ (ر.س)').fill('25');
  await d.getByRole('button', { name: 'إضافة' }).click();
  await expect(page.getByRole('region', { name: 'الرصيد الحالي' })).toContainText('75.00 ر.س');
  expect(api.callsTo('post', `/v1/admin/customers/${CUSTOMER}/wallet/adjustments`).at(-1)?.body).toEqual({ type: 'credit', amountHalalas: 2500, reason: 'تعويض إضافي' });
});
