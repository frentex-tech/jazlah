import assert from 'node:assert/strict';
import { activeKey, groupNavItems, NAV, reachable, type NavItem } from './nav.ts';

const icon = (() => null) as unknown as NavItem['icon'];
const items: NavItem[] = [
  { key: 'orders', href: '/admin/orders', icon },
  { key: 'adha', href: '/admin/adha', orHref: '/admin/adha/board', icon },
  { key: 'settings', href: '/admin/settings', icon },
];
const keys = (ok: (h: string) => boolean) => reachable(items, ok).map((i) => `${i.key}:${i.href}`);

// Every page open: each item keeps its own href.
assert.deepEqual(keys(() => true), ['orders:/admin/orders', 'adha:/admin/adha', 'settings:/admin/settings']);
// Orders only: the Adha item goes to the board (orHref), settings is gone.
assert.deepEqual(keys((h) => !h.startsWith('/admin/settings') && h !== '/admin/adha'), ['orders:/admin/orders', 'adha:/admin/adha/board']);
// Settings only: the Adha item keeps the season page; orders is gone.
assert.deepEqual(keys((h) => h === '/admin/adha' || h.startsWith('/admin/settings')), ['adha:/admin/adha', 'settings:/admin/settings']);
// Neither page: the item is left out.
assert.deepEqual(keys((h) => h === '/admin/orders'), ['orders:/admin/orders']);

assert.equal(activeKey('admin', '/admin'), 'overview');
assert.equal(activeKey('admin', '/admin/vendors/abc'), 'stores');
assert.equal(activeKey('admin', '/admin/kitchens'), 'stores');
assert.equal(activeKey('admin', '/admin/kitchens/new'), 'stores');
assert.equal(activeKey('admin', '/admin/kitchensx'), undefined);
assert.equal(activeKey('admin', '/admin/cooking'), 'cooking');
assert.equal(activeKey('admin', '/admin/staff/roles'), 'staff');

// Admin nav groups: canonical order, empty groups omitted.
const allGroups = groupNavItems(NAV.admin);
assert.deepEqual(
  allGroups.map((g) => g.key),
  ['overview', 'operations', 'catalog', 'customers', 'finance', 'system'],
);
assert.equal(
  allGroups.reduce((n, g) => n + g.items.length, 0),
  NAV.admin.length,
);
const partialGroups = groupNavItems(NAV.admin.filter((i) => i.key === 'orders' || i.key === 'settings'));
assert.deepEqual(
  partialGroups.map((g) => g.key),
  ['operations', 'system'],
);
console.log('nav: ok');
