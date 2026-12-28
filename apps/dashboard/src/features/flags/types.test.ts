import assert from 'node:assert/strict';
import { ALL_OFF, readFlags, visible } from './types.ts';

assert.deepEqual(readFlags(undefined), ALL_OFF);
assert.deepEqual(readFlags({ wallet: true, loyalty: 'yes', unknown: true }), { ...ALL_OFF, wallet: true });
assert.deepEqual(readFlags({ occasions: true, kitchens: false, adha: true }), { ...ALL_OFF, occasions: true, adha: true });
assert.deepEqual(readFlags({ feed: true, chat: true }), { ...ALL_OFF, feed: true, chat: true });
assert.deepEqual(readFlags({ visits: true }), { ...ALL_OFF, visits: true });

const items = [{ key: 'a' }, { key: 'b', flag: 'charity' as const }, { key: 'c', flag: 'wallet' as const }];
assert.deepEqual(visible(items, ALL_OFF).map((i) => i.key), ['a']);
assert.deepEqual(visible(items, { ...ALL_OFF, charity: true }).map((i) => i.key), ['a', 'b']);
console.log('flags: ok');
