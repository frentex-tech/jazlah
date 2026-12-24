import { InMemoryOccasionTypes } from '../domain/fakes/in-memory-occasion-types.fake';
import { ReadOrderOccasionTypeNamesUseCase } from './read-order-occasion-type-names.use-case';

describe('ReadOrderOccasionTypeNamesUseCase', () => {
  it('names the occasion type of each order placed from a request, leaving the others out', async () => {
    const types = new InMemoryOccasionTypes();
    types.orderTypeIds.set('order-1', '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10');

    const names = await new ReadOrderOccasionTypeNamesUseCase(types).execute([
      'order-1',
      'order-2',
      'order-1',
    ]);

    expect([...names]).toEqual([['order-1', { ar: 'عقيقة', en: 'Aqiqah' }]]);
  });
});
