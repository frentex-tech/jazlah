import {
  InMemoryFeedTypes,
  feedTypeFixture,
} from '../domain/fakes/in-memory-feed-types.fake';
import { ListPublicFeedTypesUseCase } from './list-public-feed-types.use-case';

it('lists the visible types by sort order, then the Arabic name', async () => {
  const types = new InMemoryFeedTypes([
    feedTypeFixture({
      id: 'c',
      code: 'corn',
      name: { ar: 'ذرة', en: 'Corn' },
      sortOrder: 2,
    }),
    feedTypeFixture({
      id: 'b',
      code: 'barley',
      name: { ar: 'شعير', en: 'Barley' },
      sortOrder: 1,
    }),
    feedTypeFixture({ id: 'a', code: 'alfalfa', sortOrder: 1 }),
    feedTypeFixture({ id: 'h', code: 'old', sortOrder: 0, isHidden: true }),
  ]);
  const listed = await new ListPublicFeedTypesUseCase(types).execute();
  expect(listed.map((type) => type.code)).toEqual([
    'alfalfa',
    'barley',
    'corn',
  ]);
});
