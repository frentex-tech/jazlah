import { InMemoryVendorRatings } from '../domain/fakes/in-memory-vendor-ratings.fake';
import { AddVendorRatingUseCase } from './add-vendor-rating.use-case';

describe('AddVendorRatingUseCase', () => {
  it('averages the store stars to one decimal', async () => {
    const ratings = new InMemoryVendorRatings();
    const add = new AddVendorRatingUseCase(ratings);
    await add.execute('v', 5);
    await add.execute('v', 4);
    await add.execute('v', 4);
    expect(await ratings.shownOf(['v', 'w'])).toEqual(
      new Map([
        ['v', { avg: 4.3, count: 3 }],
        ['w', { avg: null, count: 0 }],
      ]),
    );
  });

  it('shows nothing while the ratings flag is off', async () => {
    const ratings = new InMemoryVendorRatings();
    ratings.shown = false;
    await new AddVendorRatingUseCase(ratings).execute('v', 5);
    expect(await ratings.shownOf(['v'])).toBeNull();
  });
});
