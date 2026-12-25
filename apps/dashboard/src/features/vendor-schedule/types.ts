// The store's own schedule, as the generated client types it. Type-only import: the unit test runs under plain node.
import type { Schemas } from '../../api/client.ts';

export type Schedule = Schemas['VendorScheduleResponseDto'];
export type ScheduleDay = Schemas['VendorScheduleDayResponseDto'];
export type ScheduleWeek = Schemas['SetVendorScheduleDto'];
