import { InMemoryProductRatings } from '../domain/fakes/in-memory-product-ratings.fake';
import { AddProductRatingUseCase } from './add-product-rating.use-case';

describe('AddProductRatingUseCase', () => {
  it('adds the stars once to each product and averages to one decimal', async () => {
    const ratings = new InMemoryProductRatings();
    const add = new AddProductRatingUseCase(ratings);
    await add.execute(['a', 'b', 'a'], 5);
    await add.execute(['a'], 4);
    await add.execute(['a'], 4);
    expect(await ratings.shownOf(['a', 'b', 'c'])).toEqual(
      new Map([
        ['a', { avg: 4.3, count: 3 }],
        ['b', { avg: 5, count: 1 }],
        ['c', { avg: null, count: 0 }],
      ]),
    );
  });

  it('shows nothing while the ratings flag is off', async () => {
    const ratings = new InMemoryProductRatings();
    ratings.shown = false;
    await new AddProductRatingUseCase(ratings).execute(['a'], 5);
    expect(await ratings.shownOf(['a'])).toBeNull();
  });
});
