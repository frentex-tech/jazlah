import { DEFAULT_CHARITY_SETTINGS } from '../domain/default-charity-settings.constants';
import { InMemoryCharitySettings } from '../domain/fakes/in-memory-charity-settings.fake';
import { GetCharitySettingsUseCase } from './get-charity-settings.use-case';

describe('GetCharitySettingsUseCase', () => {
  it('answers the defaults until an admin saves the rules', async () => {
    await expect(
      new GetCharitySettingsUseCase(new InMemoryCharitySettings()).execute(),
    ).resolves.toEqual(DEFAULT_CHARITY_SETTINGS);
  });
});
