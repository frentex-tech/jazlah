import assert from 'node:assert/strict';
import { allowed, areaOf, changedKeys, changedRoles, type Role } from './types.ts';

assert.equal(areaOf('/admin'), 'overview');
assert.equal(areaOf('/en/admin/audit-log/abc'), 'audit');
assert.equal(areaOf('/admin/customers/abc/points'), 'loyalty');
assert.equal(areaOf('/admin/customers/abc/wallet'), 'customers');
assert.equal(areaOf('/admin/staff/roles'), 'staff');
assert.equal(areaOf('/en/admin/delivery/cod'), 'finance');
assert.equal(areaOf('/admin/delivery/codes'), 'delivery');
assert.equal(areaOf('/admin/cooking'), 'kitchens');
assert.equal(areaOf('/admin/adha'), 'settings');
assert.equal(areaOf('/en/admin/adha/board'), 'orders');
assert.equal(areaOf('/admin/adhaa/board'), null);
assert.equal(areaOf('/admin/occasions/abc'), 'orders');
assert.equal(areaOf('/en/admin/settings/occasions'), 'settings');
assert.equal(areaOf('/admin/denied'), null);
assert.equal(areaOf('/vendor/orders'), null);

const finance = { isOwner: false, permissions: ['finance' as const], platformVendorId: null };
assert.equal(allowed(finance, '/admin/finance'), true);
assert.equal(allowed(finance, '/admin/orders/1'), false);
assert.equal(allowed(finance, '/admin/denied'), true);
assert.equal(allowed({ isOwner: true, permissions: [], platformVendorId: null }, '/admin/orders'), true);
assert.equal(allowed(null, '/admin/orders'), true);

const role = (id: string, permissions: Role['permissions'], isOwner = false): Role => ({ id, name: { ar: id, en: id }, isOwner, permissions, staffCount: 1 });
const saved = [role('o', ['orders'], true), role('a', ['orders', 'finance']), role('b', ['finance'])];
assert.deepEqual(changedRoles(saved, { o: [], a: ['finance', 'orders'], b: ['finance', 'audit'] }), [{ id: 'b', permissions: ['finance', 'audit'] }]);

assert.deepEqual([...changedKeys([{ key: 'x', label: '', value: '1' }, { key: 'y', label: '', value: '2' }], [{ key: 'x', label: '', value: '1' }, { key: 'y', label: '', value: '3' }])], ['y']);
assert.equal(changedKeys(null, null).size, 0);
console.log('staff: ok');
assert.equal(areaOf('/admin/feed/reports/abc'), 'settings'); // TEMP(#149): 'feed' at regen
assert.equal(areaOf('/en/admin/settings/feed'), 'settings');
