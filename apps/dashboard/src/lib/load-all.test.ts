import assert from 'node:assert/strict';
import { fetchAllPages } from './load-all.ts';

async function testLoadsAllPagesWithQueryString() {
  const requested: string[] = [];
  const pages = [
    { items: [{ id: 'v1' }, { id: 'v2' }], nextCursor: 'cur-2' },
    { items: [{ id: 'v3' }], nextCursor: 'cur-3' },
    { items: [{ id: 'v4' }], nextCursor: null },
  ];
  let idx = 0;

  const result = await fetchAllPages('/api/admin/vendors?status=active', async (url) => {
    requested.push(url);
    return pages[idx++]!;
  });

  assert.deepEqual(result, [{ id: 'v1' }, { id: 'v2' }, { id: 'v3' }, { id: 'v4' }]);
  assert.deepEqual(requested, [
    '/api/admin/vendors?status=active&limit=50',
    '/api/admin/vendors?status=active&limit=50&cursor=cur-2',
    '/api/admin/vendors?status=active&limit=50&cursor=cur-3',
  ]);
}

async function testLoadsAllPagesWithoutQueryString() {
  const requested: string[] = [];
  const result = await fetchAllPages('/api/admin/vendors', async (url) => {
    requested.push(url);
    return { items: [{ id: 'v1' }], nextCursor: null };
  });

  assert.deepEqual(result, [{ id: 'v1' }]);
  assert.deepEqual(requested, ['/api/admin/vendors?limit=50']);
}

async function testRespectsMaxPagesCap() {
  let calls = 0;
  const result = await fetchAllPages(
    '/api/admin/vendors',
    async () => {
      calls += 1;
      return { items: [{ id: `v${calls}` }], nextCursor: `cur-${calls + 1}` };
    },
    3,
  );

  assert.equal(calls, 3);
  assert.deepEqual(result, [{ id: 'v1' }, { id: 'v2' }, { id: 'v3' }]);
}

await testLoadsAllPagesWithQueryString();
await testLoadsAllPagesWithoutQueryString();
await testRespectsMaxPagesCap();
