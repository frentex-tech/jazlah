import assert from 'node:assert/strict';
import { allowed, areaOf, auditValueKey, changedKeys, changedRoles, type Role } from './types.ts';

// P4U-5: booleans, flags and the feed codes in an audit snapshot.
assert.equal(auditValueKey('feed_type', 'feed.type.updated', 'isHidden', 'true'), 'audit.bool.yes');
assert.equal(auditValueKey('feed_type', 'feed.type.updated', 'isHidden', 'false'), 'audit.bool.no');
assert.equal(auditValueKey('operations_settings', 'settings.features.updated', 'wallet', 'true'), 'audit.flag.on');
assert.equal(auditValueKey('operations_settings', 'settings.features.updated', 'wallet', 'false'), 'audit.flag.off');
assert.equal(auditValueKey('feed_listing', 'feed.listing.removed', 'reason', 'fraud'), 'feed.removal.fraud');
assert.equal(auditValueKey('feed_buy_request', 'feed.buy_request.removed', 'reason', 'duplicate'), 'feed.removal.duplicate');
assert.equal(auditValueKey('feed_seller_application', 'feed.seller_application.rejected', 'reason', 'not_feed_business'), 'feed.rejection.not_feed_business');
assert.equal(auditValueKey('feed_listing', 'feed.listing.restored', 'status', 'active'), 'feed.badge.active');
assert.equal(auditValueKey('feed_buy_request', 'feed.buy_request.restored', 'status', 'open'), 'feed.badge.open');
assert.equal(auditValueKey('feed_seller_application', 'feed.seller_application.approved', 'status', 'approved'), 'feed.applicationStatus.approved');
assert.equal(auditValueKey('feed_report', 'feed.report.dismissed', 'status', 'dismissed'), 'feed.reportStatus.closed');
assert.equal(auditValueKey('feed_report', 'feed.report.warned', 'status', 'in_review'), 'feed.reportStatus.in_review');
// Unknown codes, free text and other keys pass through.
assert.equal(auditValueKey('feed_listing', 'feed.listing.removed', 'reason', 'new_code'), null);
assert.equal(auditValueKey('feed_listing', 'feed.listing.removed', 'status', 'pending'), null);
assert.equal(auditValueKey('user', 'feed.user.banned', 'reason', 'fraud'), null);
assert.equal(auditValueKey('feed_listing', 'feed.listing.removed', 'note', 'fraud'), null);
assert.equal(auditValueKey('feed_type', 'feed.type.updated', 'isHidden', 'True'), null);
assert.equal(auditValueKey('feed_type', 'feed.type.updated', 'name', null), null);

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
assert.equal(areaOf('/en/admin/visits/abc'), 'orders');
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
assert.equal(areaOf('/admin/feed/reports/abc'), 'feed');
assert.equal(areaOf('/en/admin/settings/feed'), 'settings');
