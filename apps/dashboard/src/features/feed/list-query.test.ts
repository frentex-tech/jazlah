import assert from 'node:assert/strict';
import { isBadCursor, readQuery, writeQuery } from './list-query.ts';

const D = { tab: 'reported', status: '', q: '' };
const valid = { tab: (v: string) => ['reported', 'published'].includes(v) };

// Read: defaults for missing, empty and invalid values.
assert.deepEqual(readQuery(new URLSearchParams('tab=published&q=%D8%B4'), D, valid), { tab: 'published', status: '', q: 'ش' });
assert.deepEqual(readQuery(new URLSearchParams('tab=nope&status='), D, valid), D);

// Write: defaults stay out, a changed view drops the page, the same view is no write.
assert.equal(writeQuery('', D, { tab: 'published' }), 'tab=published');
assert.equal(writeQuery('tab=published', D, { tab: 'reported' }), '');
assert.equal(writeQuery('tab=published&cursor=10', D, { q: 'x' }), 'tab=published&q=x');
assert.equal(writeQuery('tab=published&cursor=10', D, { tab: 'published' }), null);
assert.equal(writeQuery('tab=published', D, {}, ['10', '20']), 'tab=published&cursor=10&cursor=20');
assert.equal(writeQuery('tab=published&cursor=10&cursor=20', D, {}, ['10']), 'tab=published&cursor=10');
// Other params (none today) are kept.
assert.equal(writeQuery('x=1', D, { status: 'paused' }), 'x=1&status=paused');
console.log('list query: ok');

// A refused cursor is VALIDATION_FAILED on the `cursor` field only (P4U2-4).
assert.equal(isBadCursor('VALIDATION_FAILED', [{ field: 'cursor', constraints: ['isPageCursor'] }]), true);
assert.equal(isBadCursor('VALIDATION_FAILED', [{ field: 'q', constraints: ['maxLength'] }]), false);
assert.equal(isBadCursor('INTERNAL_ERROR', [{ field: 'cursor' }]), false);
assert.equal(isBadCursor('VALIDATION_FAILED', undefined), false);
