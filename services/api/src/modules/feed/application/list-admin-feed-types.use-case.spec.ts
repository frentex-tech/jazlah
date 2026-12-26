import { FixedClock } from '@common/time/fixed-clock.fake';
import {
  InMemoryFeedTypes,
  feedTypeFixture,
} from '../domain/fakes/in-memory-feed-types.fake';
import { ListAdminFeedTypesUseCase } from './list-admin-feed-types.use-case';

function setup() {
  const types = new InMemoryFeedTypes([
    feedTypeFixture({ id: 'a', code: 'alfalfa' }),
    feedTypeFixture({ id: 'h', code: 'old', sortOrder: 0, isHidden: true }),
  ]);
  types.activeListings.set('a', 12);
  const useCase = new ListAdminFeedTypesUseCase(
    types,
    new FixedClock(new Date('2026-12-26T10:00:00.000Z')),
  );
  return useCase;
}

it('lists the visible types with their live listings count', async () => {
  expect(await setup().execute(false)).toEqual([
    expect.objectContaining({ code: 'alfalfa', activeListingsCount: 12 }),
  ]);
});

it('adds the hidden types when asked', async () => {
  const listed = await setup().execute(true);
  expect(listed.map((type) => [type.code, type.activeListingsCount])).toEqual([
    ['old', 0],
    ['alfalfa', 12],
  ]);
});
