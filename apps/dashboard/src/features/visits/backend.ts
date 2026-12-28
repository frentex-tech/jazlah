// The store's farm visits (visits.md §5.3) and the animals registered from them (animals.md §4.1), or the in-memory
// mock with the same shapes (DASHBOARD_API_MOCK=1).
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { RegisterAnimal } from './schema';
import type { BookingQuery, Calendar, DayRule, Overrides, VendorAnimal, AnimalProduct, VisitBooking, VisitSettings, VisitSettingsWrite, Weekday, Page } from './types';

export type BookingAction = 'check-in' | 'no-show' | 'cancel';

export interface VisitsBackend {
  settings(token: string, lang: string): Promise<ApiResult<VisitSettings>>;
  saveSettings(token: string, lang: string, body: VisitSettingsWrite): Promise<ApiResult<VisitSettings>>;
  overrides(token: string, lang: string): Promise<ApiResult<Overrides>>;
  setWeekday(token: string, lang: string, weekday: Weekday, rule: DayRule): Promise<ApiResult<Overrides>>;
  clearWeekday(token: string, lang: string, weekday: Weekday): Promise<ApiResult<Overrides>>;
  setDate(token: string, lang: string, date: string, rule: DayRule): Promise<ApiResult<Overrides>>;
  clearDate(token: string, lang: string, date: string): Promise<ApiResult<Overrides>>;
  calendar(token: string, lang: string, from: string, to: string): Promise<ApiResult<Calendar>>;
  bookings(token: string, lang: string, query: BookingQuery): Promise<ApiResult<Page<VisitBooking>>>;
  booking(token: string, lang: string, id: string): Promise<ApiResult<VisitBooking>>;
  act(token: string, lang: string, id: string, action: BookingAction, reason?: string): Promise<ApiResult<VisitBooking>>;
  animalProducts(token: string, lang: string): Promise<ApiResult<{ items: AnimalProduct[] }>>;
  registerAnimal(token: string, lang: string, bookingId: string, body: RegisterAnimal): Promise<ApiResult<VendorAnimal>>;
  cancelAnimal(token: string, lang: string, id: string, note: string): Promise<ApiResult<VendorAnimal>>;
}

// shortcut: no API route yet (#166/#167 not merged), so every call answers 501 and the page shows «قريبًا»; replace with
// the generated client's typed calls when the API PRs merge, before this PR is ready.
const soon = async () => ({ ok: false as const, code: 'NOT_IMPLEMENTED', status: 501 });
const apiBackend = (): VisitsBackend => ({
  settings: soon, saveSettings: soon, overrides: soon, setWeekday: soon, clearWeekday: soon, setDate: soon, clearDate: soon,
  calendar: soon, bookings: soon, booking: soon, act: soon, animalProducts: soon, registerAnimal: soon, cancelAnimal: soon,
});

export function visitsBackend(): VisitsBackend {
  return mockBackends()?.visits ?? apiBackend();
}
