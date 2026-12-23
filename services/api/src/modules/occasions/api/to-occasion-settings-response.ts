import type { OccasionSettings } from '../domain/occasion-settings.type';
import type { OccasionSettingsResponseDto } from './dto/occasion-settings-response.dto';

/** The occasion rules as the settings endpoints answer them. */
export function toOccasionSettingsResponse(
  settings: OccasionSettings,
): OccasionSettingsResponseDto {
  return {
    ...settings,
    arrivalWindows: settings.arrivalWindows.map(({ start, end }) => ({
      start,
      end,
    })),
    productIds: [...settings.productIds],
  };
}
