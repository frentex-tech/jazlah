// The store's farm visits (visits.md §5.3) and the animals registered from them (animals.md §4.1), or the in-memory
// mock with the same shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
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

function apiBackend(): VisitsBackend {
  const api = apiClient();
  const h = headers;
  return {
    settings: (t, l) => call(api.GET('/v1/vendor/visit-settings', { headers: h(t, l) })),
    saveSettings: (t, l, body) => call(api.PUT('/v1/vendor/visit-settings', { body, headers: h(t, l) })),
    overrides: (t, l) => call(api.GET('/v1/vendor/visit-slots/overrides', { headers: h(t, l) })),
    setWeekday: (t, l, weekday, body) => call(api.PUT('/v1/vendor/visit-slots/weekdays/{weekday}', { params: { path: { weekday } }, body, headers: h(t, l) })),
    clearWeekday: (t, l, weekday) => call(api.DELETE('/v1/vendor/visit-slots/weekdays/{weekday}', { params: { path: { weekday } }, headers: h(t, l) })),
    setDate: (t, l, date, body) => call(api.PUT('/v1/vendor/visit-slots/dates/{date}', { params: { path: { date } }, body, headers: h(t, l) })),
    clearDate: (t, l, date) => call(api.DELETE('/v1/vendor/visit-slots/dates/{date}', { params: { path: { date } }, headers: h(t, l) })),
    calendar: (t, l, from, to) => call(api.GET('/v1/vendor/visit-slots', { params: { query: { from, to } }, headers: h(t, l) })),
    bookings: (t, l, { status, ...q }) =>
      call(api.GET('/v1/vendor/visits', { params: { query: { ...q, status: status?.length ? status.join(',') : undefined } }, headers: h(t, l) })),
    booking: (t, l, id) => call(api.GET('/v1/vendor/visits/{id}', { params: { path: { id } }, headers: h(t, l) })),
    act: (t, l, id, action, reason) =>
      action === 'cancel'
        ? call(api.POST('/v1/vendor/visits/{id}/cancel', { params: { path: { id } }, body: { reason: reason ?? '' }, headers: h(t, l) }))
        : call(api.POST(action === 'check-in' ? '/v1/vendor/visits/{id}/check-in' : '/v1/vendor/visits/{id}/no-show', { params: { path: { id } }, headers: h(t, l) })),
    animalProducts: (token, lang) => call(api.GET('/v1/vendor/animals/products', { headers: headers(token, lang) })),
    registerAnimal: (token, lang, bookingId, body) =>
      call(api.POST('/v1/vendor/visits/{bookingId}/animals', { params: { path: { bookingId } }, body, headers: headers(token, lang) })),
    cancelAnimal: (token, lang, id, note) => call(api.POST('/v1/vendor/animals/{id}/cancel', { params: { path: { id } }, body: { note }, headers: headers(token, lang) })),
  };
}

export function visitsBackend(): VisitsBackend {
  return mockBackends()?.visits ?? apiBackend();
}
