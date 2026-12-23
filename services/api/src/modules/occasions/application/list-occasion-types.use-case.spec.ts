import { InMemoryOccasionTypes } from '../domain/fakes/in-memory-occasion-types.fake';
import { ListOccasionTypesUseCase } from './list-occasion-types.use-case';

describe('ListOccasionTypesUseCase', () => {
  it('lists the types in display order', async () => {
    const types = new InMemoryOccasionTypes();
    const [aqiqah] = types.types;
    types.types = [
      { ...aqiqah, id: 'wedding', code: 'wedding', sortOrder: 1 },
      ...types.types,
    ];
    const found = await new ListOccasionTypesUseCase(types).execute();
    expect(found.map((t) => t.code)).toEqual(['wedding', 'aqiqah']);
  });

  it('answers an empty list when there are none', async () => {
    const types = new InMemoryOccasionTypes([]);
    await expect(
      new ListOccasionTypesUseCase(types).execute(),
    ).resolves.toEqual([]);
  });
});
