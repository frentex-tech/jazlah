import assert from 'node:assert/strict';
import { reachable, type NavItem } from './nav.ts';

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
console.log('nav: ok');
