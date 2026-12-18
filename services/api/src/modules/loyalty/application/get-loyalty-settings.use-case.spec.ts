import { DEFAULT_LOYALTY_SETTINGS } from '../domain/default-loyalty-settings.constants';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { GetLoyaltySettingsUseCase } from './get-loyalty-settings.use-case';

describe('GetLoyaltySettingsUseCase', () => {
  it('answers the defaults until an admin saves others', async () => {
    expect(
      await new GetLoyaltySettingsUseCase(
        new InMemoryLoyaltySettings(),
      ).execute(),
    ).toEqual(DEFAULT_LOYALTY_SETTINGS);
  });
});
