import assert from 'node:assert/strict';
import { cookBody, cookRow, orderBody, orderDraftOf, orderErrorOf } from './product-order.ts';
import { ProductCookingSchema } from './schema.ts';

const dish = 'd1000000-0000-4000-8000-000000000001';
const other = 'd1000000-0000-4000-8000-000000000002';

// Today's product (no orderType) reads as ready meat; the flag off sends nothing new; adha keeps its type.
assert.deepEqual(orderDraftOf(null), { orderType: 'ready_meat', dishId: '' });
assert.deepEqual(orderDraftOf({ orderType: 'cooked', dish: { id: dish, name: { ar: 'مندي', en: 'Mandi' } }, dishId: null }), { orderType: 'cooked', dishId: dish });
assert.deepEqual(orderBody({ orderType: 'cooked', dishId: dish }, false), {});
assert.deepEqual(orderBody({ orderType: 'cooked', dishId: dish }, true), { orderType: 'cooked', dishId: dish });
assert.deepEqual(orderBody({ orderType: 'ready_meat', dishId: dish }, true), { orderType: 'ready_meat' });
assert.deepEqual(orderBody({ orderType: 'adha', dishId: '' }, true), { orderType: 'adha' });

assert.deepEqual(orderErrorOf('COOKING_PLATFORM_ONLY', undefined, true), { field: 'orderType', reason: 'platformOnly' });
assert.deepEqual(orderErrorOf('NOT_FOUND', { field: 'dishId' }, true), { field: 'dishId', reason: 'notFound' });
assert.equal(orderErrorOf('NOT_FOUND', undefined, false), null); // the product itself
assert.deepEqual(orderErrorOf('VALIDATION_FAILED', [{ field: 'name.ar' }, { field: 'dishId' }], true), { field: 'dishId', reason: 'dishRequired' });
assert.equal(orderErrorOf('VALIDATION_FAILED', [{ field: 'name.ar' }], false), null);

// Cook rows: SAR → halalas, empty price is free, duplicates and missing dishes refused per row.
assert.deepEqual(cookBody([cookRow(dish, '60'), cookRow(other, '')]), { body: { cookOptions: [{ dishId: dish, extraPriceHalalas: 6000 }, { dishId: other, extraPriceHalalas: 0 }] } });
assert.deepEqual(cookBody([cookRow(dish, '60'), cookRow(dish, 'x'), cookRow('', '1')]), { errors: { 1: { dishId: 'duplicate', price: 'invalid' }, 2: { dishId: 'required' } } });
assert.deepEqual(cookBody([]), { body: { cookOptions: [] } });

// The route refuses duplicates too.
assert.equal(ProductCookingSchema.safeParse({ cookOptions: [{ dishId: dish, extraPriceHalalas: 0 }, { dishId: dish, extraPriceHalalas: 1 }] }).success, false);
assert.equal(ProductCookingSchema.safeParse({ cookOptions: [{ dishId: dish, extraPriceHalalas: 6000 }] }).success, true);
console.log('kitchens/product-order ok');
