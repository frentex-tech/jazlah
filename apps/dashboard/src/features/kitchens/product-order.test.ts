import assert from 'node:assert/strict';
import { cookBody, cookRow, orderBody, orderDraftOf, orderErrorOf } from './product-order.ts';
import { ProductCookingSchema } from './schema.ts';

const dish = 'd1000000-0000-4000-8000-000000000001';
const other = 'd1000000-0000-4000-8000-000000000002';

// A new product reads as ready meat; the flag off sends nothing new; only a changed type or dish is sent.
assert.deepEqual(orderDraftOf(null), { orderType: 'ready_meat', dishId: '' });
assert.deepEqual(orderDraftOf({ orderType: 'cooked', dishId: dish }), { orderType: 'cooked', dishId: dish });
const ready = { orderType: 'ready_meat', dishId: '' } as const;
const cooked = { orderType: 'cooked', dishId: dish } as const;
assert.deepEqual(orderBody(cooked, null, false), {});
assert.deepEqual(orderBody(cooked, ready, false), {});
// Create: the default ready meat sends nothing, another type is sent.
assert.deepEqual(orderBody(ready, null, true), {});
assert.deepEqual(orderBody({ orderType: 'ready_meat', dishId: dish }, null, true), {});
assert.deepEqual(orderBody(cooked, null, true), { orderType: 'cooked', dishId: dish });
// Edit: unchanged sends nothing (a stale dish on ready meat does not count); a new type or dish is sent.
assert.deepEqual(orderBody(ready, ready, true), {});
assert.deepEqual(orderBody({ orderType: 'ready_meat', dishId: dish }, ready, true), {});
assert.deepEqual(orderBody(cooked, cooked, true), {});
assert.deepEqual(orderBody({ orderType: 'adha', dishId: '' }, { orderType: 'adha', dishId: '' }, true), {});
assert.deepEqual(orderBody({ orderType: 'adha', dishId: '' }, ready, true), { orderType: 'adha' });
assert.deepEqual(orderBody(ready, { orderType: 'adha', dishId: '' }, true), { orderType: 'ready_meat' });
assert.deepEqual(orderBody(cooked, ready, true), { orderType: 'cooked', dishId: dish });
assert.deepEqual(orderBody({ orderType: 'cooked', dishId: other }, cooked, true), { orderType: 'cooked', dishId: other });
assert.deepEqual(orderBody({ orderType: 'ready_meat', dishId: dish }, cooked, true), { orderType: 'ready_meat' });

assert.deepEqual(orderErrorOf('COOKING_PLATFORM_ONLY', undefined), { field: 'orderType', reason: 'platformOnly' });
assert.deepEqual(orderErrorOf('NOT_FOUND', { field: 'dishId' }), { field: 'dishId', reason: 'notFound' });
// adha §1: an Adha type with the flag off lands on the type; another feature's FEATURE_DISABLED does not.
assert.deepEqual(orderErrorOf('FEATURE_DISABLED', { feature: 'adha' }), { field: 'orderType', reason: 'adhaOff' });
assert.equal(orderErrorOf('FEATURE_DISABLED', { feature: 'kitchens' }), null);
assert.equal(orderErrorOf('NOT_FOUND', undefined), null); // the product itself, even when a dish was sent
assert.equal(orderErrorOf('NOT_FOUND', { field: 'zoneIds' }), null);
assert.deepEqual(orderErrorOf('VALIDATION_FAILED', [{ field: 'name.ar' }, { field: 'dishId' }]), { field: 'dishId', reason: 'dishRequired' });
assert.equal(orderErrorOf('VALIDATION_FAILED', [{ field: 'name.ar' }]), null);

// Cook rows: SAR → halalas, empty price is free, duplicates and missing dishes refused per row.
assert.deepEqual(cookBody([cookRow(dish, '60'), cookRow(other, '')]), { body: { cookOptions: [{ dishId: dish, extraPriceHalalas: 6000 }, { dishId: other, extraPriceHalalas: 0 }] } });
assert.deepEqual(cookBody([cookRow(dish, '60'), cookRow(dish, 'x'), cookRow('', '1')]), { errors: { 1: { dishId: 'duplicate', price: 'invalid' }, 2: { dishId: 'required' } } });
assert.deepEqual(cookBody([]), { body: { cookOptions: [] } });

// The route refuses duplicates too.
assert.equal(ProductCookingSchema.safeParse({ cookOptions: [{ dishId: dish, extraPriceHalalas: 0 }, { dishId: dish, extraPriceHalalas: 1 }] }).success, false);
assert.equal(ProductCookingSchema.safeParse({ cookOptions: [{ dishId: dish, extraPriceHalalas: 6000 }] }).success, true);
console.log('kitchens/product-order ok');
