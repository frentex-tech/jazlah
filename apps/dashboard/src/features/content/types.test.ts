import assert from 'node:assert/strict';
import { test } from 'node:test';
import { linkError, linkOf, moved, windowOk } from './types.ts';

test('linkOf sends only what the kind needs', () => {
  assert.equal(linkOf({ kind: '', target: 'x' }), null);
  assert.deepEqual(linkOf({ kind: 'store', target: 'abc' }), { kind: 'store', id: 'abc' });
  assert.deepEqual(linkOf({ kind: 'url', target: ' https://jazla-sa.com/eid ' }), { kind: 'url', url: 'https://jazla-sa.com/eid' });
  assert.deepEqual(linkOf({ kind: 'occasions', target: 'stale' }), { kind: 'occasions' });
});

test('linkError wants a target, and an https url', () => {
  assert.equal(linkError({ kind: 'product', target: '' }), 'target');
  assert.equal(linkError({ kind: 'url', target: 'http://x.com' }), 'url');
  assert.equal(linkError({ kind: 'url', target: 'not a url' }), 'url');
  assert.equal(linkError({ kind: 'url', target: 'https://x.com/a' }), null);
  assert.equal(linkError({ kind: 'feed', target: '' }), null);
});

test('moved reorders and clamps', () => {
  assert.deepEqual(moved(['a', 'b', 'c'], 'c', 0), ['c', 'a', 'b']);
  assert.deepEqual(moved(['a', 'b', 'c'], 'a', 9), ['b', 'c', 'a']);
  assert.deepEqual(moved(['a', 'b', 'c'], 'b', 1), ['a', 'b', 'c']);
});

test('windowOk', () => {
  assert.equal(windowOk('', ''), true);
  assert.equal(windowOk('2026-12-20T10:00', '2026-12-20T09:00'), false);
  assert.equal(windowOk('2026-12-20T10:00', '2026-12-21T09:00'), true);
});
