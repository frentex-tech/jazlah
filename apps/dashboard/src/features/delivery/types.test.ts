import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEXT, pendingBatches, shortRef } from './types.ts';

test('pending batches sum their shipments; unreserved cash is not counted', () => {
  const item = (settlementId: string | null, amountHalalas: number) => ({ shipmentId: 's', orderId: 'o', provider: 'manual', amountHalalas, settlementId });
  assert.deepEqual(pendingBatches([item('b1', 100), item(null, 50), item('b1', 25), item('b2', 10)]), [{ id: 'b1', totalHalalas: 125 }, { id: 'b2', totalHalalas: 10 }]);
});

test('a failed delivery can be retried or returned; a delivered one cannot move', () => {
  assert.deepEqual(NEXT.failed, ['in_transit', 'returned']);
  assert.deepEqual(NEXT.delivered, []);
  assert.equal(shortRef('5a1e0000-0000-4000-8000-000000000480'), '00000480');
});
