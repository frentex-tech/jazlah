import { DEFAULT_OCCASION_SETTINGS } from '../domain/default-occasion-settings.constants';
import { InMemoryOccasionSettings } from '../domain/fakes/in-memory-occasion-settings.fake';
import { GetOccasionSettingsUseCase } from './get-occasion-settings.use-case';

it('answers the rules, the defaults until saved', async () => {
  const settings = new InMemoryOccasionSettings();
  const useCase = new GetOccasionSettingsUseCase(settings);
  expect(await useCase.execute()).toEqual(DEFAULT_OCCASION_SETTINGS);
  settings.settings = { ...DEFAULT_OCCASION_SETTINGS, depositPct: 25 };
  expect((await useCase.execute()).depositPct).toBe(25);
});
