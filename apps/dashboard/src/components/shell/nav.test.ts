import assert from 'node:assert/strict';
import { activeKey } from './nav.ts';

assert.equal(activeKey('admin', '/admin'), 'overview');
assert.equal(activeKey('admin', '/admin/vendors/abc'), 'stores');
assert.equal(activeKey('admin', '/admin/kitchens'), 'stores');
assert.equal(activeKey('admin', '/admin/kitchens/new'), 'stores');
assert.equal(activeKey('admin', '/admin/kitchensx'), undefined);
assert.equal(activeKey('admin', '/admin/cooking'), 'cooking');
assert.equal(activeKey('admin', '/admin/staff/roles'), 'staff');
console.log('nav: ok');
