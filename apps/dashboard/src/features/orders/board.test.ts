import assert from 'node:assert/strict';
import { toLanes } from './types.ts';

const o = (id: string, status: Parameters<typeof toLanes>[0][number]['status'], createdAt: string) => ({ id, status, createdAt });
const lanes = toLanes([o('b', 'new', '2026-12-18T10:00:00Z'), o('a', 'new', '2026-12-18T09:00:00Z'), o('c', 'confirmed', '2026-12-18T08:00:00Z'), o('d', 'preparing', '2026-12-18T07:00:00Z'), o('e', 'ready', '2026-12-18T07:00:00Z'), o('f', 'out_for_delivery', '2026-12-18T07:00:00Z'), o('g', 'picked_up', '2026-12-18T06:00:00Z'), o('h', 'delivered', '2026-12-18T06:00:00Z'), o('i', 'cancelled', '2026-12-18T06:00:00Z')]);
assert.deepEqual(lanes.new.map((x) => x.id), ['c', 'a', 'b']); // oldest first; confirmed (paid) orders are new to the store
assert.deepEqual(lanes.preparing.map((x) => x.id), ['d']);
assert.deepEqual(lanes.ready.map((x) => x.id), ['e']);
assert.deepEqual(lanes.courier.map((x) => x.id), ['g', 'f']);
assert.equal(Object.values(lanes).flat().length, 7); // delivered and cancelled are off the board
console.log('orders board: ok');
