import { DEFAULT_FEED_SETTINGS } from '../domain/default-feed-settings.constants';
import { InMemoryFeedSettings } from '../domain/fakes/in-memory-feed-settings.fake';
import { GetFeedSettingsUseCase } from './get-feed-settings.use-case';

it('answers the stored rules', async () => {
  const settings = new InMemoryFeedSettings({
    ...DEFAULT_FEED_SETTINGS,
    listingDays: 45,
  });
  expect(await new GetFeedSettingsUseCase(settings).execute()).toEqual({
    ...DEFAULT_FEED_SETTINGS,
    listingDays: 45,
  });
});
