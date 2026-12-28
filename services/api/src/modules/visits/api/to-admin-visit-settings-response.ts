import type { VisitSettings } from '../domain/visit-settings.type';
import type { AdminVisitSettingsResponseDto } from './dto/admin-visit-settings-response.dto';
import { toVisitWeekSlotsResponse } from './to-visit-week-slots-response';

export function toAdminVisitSettingsResponse(
  settings: VisitSettings,
): AdminVisitSettingsResponseDto {
  return {
    defaultSlots: toVisitWeekSlotsResponse(settings.defaultSlots),
    maxVisitorsPerBooking: settings.maxVisitorsPerBooking,
    bookingHorizonDays: settings.bookingHorizonDays,
    minLeadMinutes: settings.minLeadMinutes,
    depositPayHours: settings.depositPayHours,
  };
}
