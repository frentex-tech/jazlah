import type { ClientSettingsResponseDto } from './dto/client-settings-response.dto';
import type { FeatureFlags } from './feature-flags.type';
import type { OperationsSettings } from './operations-settings.type';

/** What the apps may read of the settings: no capacity, cut-offs or closed days. */
export function toClientSettingsResponse(
  settings: OperationsSettings,
  features: FeatureFlags,
): ClientSettingsResponseDto {
  return {
    deliveryWindow: { ...settings.deliveryWindow },
    bookingHorizonDays: settings.bookingHorizonDays,
    minOrderHalalas: settings.minOrderHalalas,
    deliveryFeeHalalas: settings.deliveryFeeHalalas,
    codEnabled: settings.cod.enabled,
    codMaxOrderHalalas: settings.cod.maxOrderHalalas,
    paused: { ...settings.paused },
    features: { ...features },
    // shortcut: no support contacts until they become admin-editable settings (Part 1 contract follow-up).
    support: { whatsapp: null, phone: null },
  };
}
