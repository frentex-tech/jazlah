import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { Schemas } from '../src/api/client';
import { adminMe, clientSettings } from './fixtures';
import { error, expect, signInAs, test } from './stub';
import { pick } from '../e2e/pickers';

// ADM-DSH-1 (#113) on the real build: GET /v1/admin/me (isOwner, permissions) for the menu and the route guard,
// GET/POST /v1/admin/staff, GET/PATCH /v1/admin/roles, GET /v1/admin/audit-log and …/{id}.

const me = adminMe;
const role = (id: string, ar: string, permissions: Schemas['AdminArea'][], isOwner = false): Schemas['RoleResponseDto'] => ({ id, name: { ar, en: ar }, isOwner, permissions, staffCount: 1 });
const OWNER = '40404040-3333-4333-8333-000000000001';
const SUPPORT = '40404040-3333-4333-8333-000000000002';
const ENTRY = '40404040-4444-4444-8444-000000000001';
const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { staffRoles: true, finance: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  api.on('get', '/v1/admin/roles', 200, { items: [role(OWNER, 'المالك', [], true), role(SUPPORT, 'دعم العملاء', ['orders'])], nextCursor: null });
});

test('a finance-only admin sees the finance item only, and other pages are denied', async ({ page, api }) => {
  api.on('get', '/v1/admin/me', 200, me({ isOwner: false, permissions: ['finance'] }));
  await page.goto('/admin/orders');
  await expect(nav(page).getByRole('link')).toHaveText(['المالية']);
  await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
});

test('invite sends CreateStaffDto; the matrix sends UpdateRoleDto for the changed role only', async ({ page, api }) => {
  api.on('get', '/v1/admin/me', 200, me());
  api.on('get', '/v1/admin/staff', 200, { items: [], nextCursor: null });
  api.on('post', '/v1/admin/staff', 201, { id: '40404040-5555-4555-8555-000000000001', name: 'سارة', phone: '+966*******67', role: { id: SUPPORT, name: { ar: 'دعم العملاء', en: 'Support' } }, lastSignInAt: null, isActive: true });
  api.on('patch', '/v1/admin/roles/{id}', 200, role(SUPPORT, 'دعم العملاء', ['orders', 'complaints']));
  await page.goto('/admin/staff');
  await page.getByRole('button', { name: 'دعوة موظف' }).first().click();
  const d = page.getByRole('dialog', { name: 'دعوة موظف' });
  await d.getByLabel('الاسم').fill('سارة');
  await d.getByLabel('رقم الجوال').fill('551234567');
  await pick(d.getByRole('combobox', { name: 'الدور' }), { label: 'دعم العملاء' });
  await d.getByRole('button', { name: 'إرسال الدعوة' }).click();
  await expect.poll(() => api.callsTo('post', '/v1/admin/staff').at(-1)?.body).toEqual({ name: 'سارة', phone: '+966551234567', roleId: SUPPORT });

  await page.goto('/admin/staff/roles');
  await page.getByRole('checkbox', { name: 'دعم العملاء: الشكاوى' }).check();
  await page.getByRole('button', { name: 'حفظ التغييرات' }).click();
  await expect.poll(() => api.callsTo('patch', `/v1/admin/roles/${SUPPORT}`).at(-1)?.body).toEqual({ permissions: ['orders', 'complaints'] });
  expect(api.callsTo('patch', `/v1/admin/roles/${OWNER}`)).toHaveLength(0);
});

test('the staff and role forms name the self-role and above-you refusals (#681)', async ({ page, api }) => {
  const member = { id: '40404040-5555-4555-8555-000000000002', name: 'سارة', phone: '+966*******67', role: { id: SUPPORT, name: { ar: 'دعم العملاء', en: 'Support' } }, lastSignInAt: null, isActive: true };
  api.on('get', '/v1/admin/me', 200, me());
  api.on('get', '/v1/admin/staff', 200, { items: [member], nextCursor: null });
  api.on('patch', '/v1/admin/staff/{id}', 409, error('STAFF_SELF_ROLE_CHANGE'));
  await page.goto('/admin/staff');
  await page.getByRole('button', { name: 'تعديل سارة' }).click();
  const d = page.getByRole('dialog', { name: 'سارة' });
  await pick(d.getByRole('combobox', { name: 'الدور' }), { label: 'المالك' });
  await d.getByRole('button', { name: 'حفظ' }).click();
  await expect(page.getByRole('status').getByText('لا يمكنك تغيير دورك. اطلب ذلك من المالك.')).toBeVisible();
  // A refusal keeps the dialog open: saving again gets the next answer.
  api.on('patch', '/v1/admin/staff/{id}', 403, error('TARGET_ABOVE_YOU'));
  await d.getByRole('button', { name: 'حفظ' }).click();
  await expect(page.getByRole('status').getByText('لا يمكنك تعديل موظف لديه صلاحيات لا تملكها أو مالك.')).toBeVisible();

  api.on('patch', '/v1/admin/roles/{id}', 403, error('TARGET_ABOVE_YOU'));
  await page.goto('/admin/staff/roles');
  await page.getByRole('checkbox', { name: 'دعم العملاء: الشكاوى' }).check();
  await page.getByRole('button', { name: 'حفظ التغييرات' }).click();
  await expect(page.getByRole('status').getByText('لا يمكنك تعديل دور فيه صلاحيات لا تملكها.')).toBeVisible();
});

test('a new role is created with no areas and shows in the matrix (QA U-20)', async ({ page, api }) => {
  api.on('get', '/v1/admin/me', 200, me());
  const NEW = '40404040-3333-4333-8333-000000000009';
  api.on('post', '/v1/admin/roles', 201, role(NEW, 'مراجع', []));
  await page.goto('/admin/staff/roles');
  await page.getByRole('button', { name: 'دور جديد' }).click();
  const d = page.getByRole('dialog', { name: 'دور جديد' });
  await d.getByLabel('اسم الدور بالعربية').fill('مراجع');
  await d.getByLabel('اسم الدور بالإنجليزية').fill('Reviewer');
  api.on('get', '/v1/admin/roles', 200, { items: [role(OWNER, 'المالك', [], true), role(SUPPORT, 'دعم العملاء', ['orders']), role(NEW, 'مراجع', [])], nextCursor: null });
  await d.getByRole('button', { name: 'إضافة' }).click();
  await expect.poll(() => api.callsTo('post', '/v1/admin/roles').at(-1)?.body).toEqual({ name: { ar: 'مراجع', en: 'Reviewer' }, permissions: [] });
  await expect(page.getByRole('checkbox', { name: 'مراجع: الطلبات' })).not.toBeChecked();
});

// Run from apps/dashboard, as every Playwright config here. The roles matrix and the complaint assignee picker read a whole list in one page of 100; the contract must allow it.
test('reads roles 100 at a time, within the contract’s maximum', async ({ page, api }) => {
  api.on('get', '/v1/admin/me', 200, me());
  await page.goto('/admin/staff/roles');
  await expect.poll(() => api.callsTo('get', '/v1/admin/roles').at(-1)?.query.toString()).toBe('limit=100');
  const contract = JSON.parse(readFileSync('../../services/api/openapi.json', 'utf8')) as {
    paths: Record<string, { get: { parameters: { name: string; schema: { maximum?: number } }[] } }>;
  };
  for (const path of ['/v1/admin/roles', '/v1/admin/staff']) {
    expect(contract.paths[path]?.get.parameters.find((p) => p.name === 'limit')?.schema.maximum).toBeGreaterThanOrEqual(100);
  }
});

test('the audit log names actions and entities, filters with the contract query, and an entry without a snapshot says so', async ({ page, api }) => {
  api.on('get', '/v1/admin/me', 200, me());
  api.on('get', '/v1/admin/staff', 200, { items: [], nextCursor: null });
  const entry = { id: ENTRY, number: 'A-9119', actor: null, action: 'finance.payout.paid', entity: { type: 'vendor_payout', id: ENTRY, label: null }, ip: null, at: '2026-12-18T09:00:00.000Z' };
  api.on('get', '/v1/admin/audit-log', 200, { items: [entry], nextCursor: null });
  api.on('get', '/v1/admin/audit-log/{id}', 200, { ...entry, before: null, after: null });
  await page.goto('/admin/audit-log');
  const row = page.getByRole('row').filter({ hasText: 'تحويل مستحقات تاجر' });
  await expect(row).toContainText('النظام');
  await expect(row).toContainText('مستحقات تاجر');
  await expect(row).not.toContainText('vendor_payout');
  await pick(page.getByRole('combobox', { name: 'الإجراء' }), 'finance.payout.paid');
  await expect.poll(() => api.callsTo('get', '/v1/admin/audit-log').at(-1)?.query.toString()).toBe('action=finance.payout.paid');
  await row.getByRole('link', { name: 'تحويل مستحقات تاجر' }).click();
  await expect(page).toHaveURL(new RegExp(`${ENTRY}$`));
  await expect(page.getByText('لا توجد تفاصيل')).toBeVisible();
});

test('a role change shows its areas by name, and a feature change its flag by name (QA A-6)', async ({ page, api }) => {
  api.on('get', '/v1/admin/me', 200, me());
  const at = '2026-12-18T09:00:00.000Z';
  const roleEntry = { id: ENTRY, number: 'A-9120', actor: null, action: 'staff.role.changed', entity: { type: 'staff_role', id: SUPPORT, label: 'دعم' }, ip: null, at };
  const areas = (value: string): Schemas['AuditChangeResponseDto'] => ({ key: 'permissions', label: 'الصلاحيات', value });
  api.on('get', '/v1/admin/audit-log/{id}', 200, { ...roleEntry, before: [areas('orders, customers')], after: [areas('orders, customers, audit, newArea')] });
  await page.goto(`/admin/audit-log/${ENTRY}`);
  await expect(page.locator('section').filter({ hasText: 'قبل التعديل' })).toContainText('الطلبات، العملاء');
  await expect(page.locator('section').filter({ hasText: 'بعد التعديل' })).toContainText('الطلبات، العملاء، سجل التدقيق، newArea');

  const flag = (value: string): Schemas['AuditChangeResponseDto'] => ({ key: 'wallet', label: 'wallet', value });
  api.on('get', '/v1/admin/audit-log/{id}', 200, { ...roleEntry, action: 'settings.features.updated', entity: { type: 'operations_settings', id: SUPPORT, label: null }, before: [flag('false')], after: [flag('true')] });
  await page.reload();
  await expect(page.locator('section').filter({ hasText: 'قبل التعديل' })).toContainText(/المحفظة\s*متوقفة/);
  await expect(page.locator('section').filter({ hasText: 'بعد التعديل' })).toContainText(/المحفظة\s*مفعّلة/);

  // P4U-5: any other boolean (a feed type's «مخفي») reads «نعم / لا», not the raw text.
  const hidden = (value: string): Schemas['AuditChangeResponseDto'] => ({ key: 'isHidden', label: 'مخفي', value });
  api.on('get', '/v1/admin/audit-log/{id}', 200, { ...roleEntry, action: 'feed.type.updated', entity: { type: 'feed_type', id: SUPPORT, label: 'شعير' }, before: [hidden('false')], after: [hidden('true')] });
  await page.reload();
  await expect(page.locator('section').filter({ hasText: 'قبل التعديل' })).toContainText(/مخفي\s*لا/);
  await expect(page.locator('section').filter({ hasText: 'بعد التعديل' })).toContainText(/مخفي\s*نعم/);
  await expect(page.getByText('true', { exact: true })).toHaveCount(0);

  // The feed snapshots' codes read with the feed screens' labels; an unknown code shows as received.
  const field = (key: string, label: string, value: string): Schemas['AuditChangeResponseDto'] => ({ key, label, value });
  api.on('get', '/v1/admin/audit-log/{id}', 200, {
    ...roleEntry, action: 'feed.listing.removed', entity: { type: 'feed_listing', id: SUPPORT, label: 'برسيم' },
    before: [field('status', 'الحالة', 'active')], after: [field('status', 'الحالة', 'removed'), field('reason', 'السبب', 'fraud'), field('note', 'الملاحظة', 'new_code')],
  });
  await page.reload();
  await expect(page.locator('section').filter({ hasText: 'قبل التعديل' })).toContainText(/الحالة\s*منشور/);
  const after = page.locator('section').filter({ hasText: 'بعد التعديل' });
  await expect(after).toContainText(/الحالة\s*محذوف/);
  await expect(after).toContainText(/السبب\s*احتيال/);
  await expect(after).toContainText(/الملاحظة\s*new_code/);
});
