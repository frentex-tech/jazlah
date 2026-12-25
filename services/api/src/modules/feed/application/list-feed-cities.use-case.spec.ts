import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryFeedCitySources } from '../domain/fakes/in-memory-feed-city-sources.fake';
import { ListFeedCitiesUseCase } from './list-feed-cities.use-case';

const NOW = new Date('2026-12-26T10:00:00.000Z');

function setup() {
  const sources = new InMemoryFeedCitySources(
    ['الرياض', 'جدة', 'الرياض'],
    ['حائل', 'جدة', 'الخرج', 'حائل'],
  );
  const clock = new FixedClock(NOW);
  return { sources, clock, useCase: new ListFeedCitiesUseCase(sources, clock) };
}

it('puts the coverage cities first in order, then the rest by Arabic name, once each', async () => {
  const { useCase } = setup();
  expect(await useCase.execute()).toEqual(['الرياض', 'جدة', 'الخرج', 'حائل']);
});

it('answers from its copy for 60 seconds, then reads again', async () => {
  const { useCase, sources, clock } = setup();
  await useCase.execute();
  sources.market = ['بريدة'];
  clock.set(new Date(NOW.getTime() + 59_999));
  expect(await useCase.execute()).toContain('حائل');
  expect(sources.reads).toBe(1);
  clock.set(new Date(NOW.getTime() + 60_000));
  expect(await useCase.execute()).toEqual(['الرياض', 'جدة', 'بريدة']);
  expect(sources.reads).toBe(2);
});
