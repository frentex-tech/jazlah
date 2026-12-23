import type { AdhaSeasonRow } from './adha-season-row.type';
import type { AdhaDayDto } from './dto/adha-day.dto';
import type { ReplaceAdhaSeasonDto } from './dto/replace-adha-season.dto';

/** Season fixtures for the adha unit tests (excluded from the build). */
export const CUT_A = '0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21';
export const CUT_B = '5d2c9a10-1e3f-4b6a-8c7d-9e0f1a2b3c4d';

export function dayInput(
  date: string,
  changes: Partial<AdhaDayDto> = {},
): AdhaDayDto {
  return {
    date,
    methods: 'both',
    cookingAllowed: false,
    allowedCutIds: [CUT_A, CUT_B],
    slots: [{ start: '07:00', end: '11:00', capacity: 30 }],
    ...changes,
  };
}

export function seasonInput(
  changes: Partial<ReplaceAdhaSeasonDto> = {},
): ReplaceAdhaSeasonDto {
  return {
    hijriYear: 1448,
    bookingOpensAt: '2027-04-25T21:00:00.000Z',
    earlyBookingEndsAt: '2027-05-05T20:59:59.000Z',
    lastBookingDate: '2027-05-15',
    eidDate: '2027-05-16',
    cancelUntilHoursBefore: 48,
    days: [dayInput('2027-05-16')],
    ...changes,
  };
}

type DayRow = AdhaSeasonRow['days'][number];

export function dayRow(
  date: string,
  slots: DayRow['slots'],
  changes: Partial<DayRow> = {},
): DayRow {
  return {
    id: `day-${date}`,
    date: new Date(`${date}T00:00:00.000Z`),
    methods: 'both',
    cookingAllowed: false,
    allowedCutIds: [CUT_A, CUT_B],
    slots,
    ...changes,
  };
}

export function seasonRow(changes: Partial<AdhaSeasonRow> = {}): AdhaSeasonRow {
  return {
    id: '6f1c2a8e-3b4d-4e5f-9a0b-1c2d3e4f5a6b',
    hijriYear: 1448,
    isActive: false,
    bookingOpensAt: new Date('2027-04-25T21:00:00.000Z'),
    earlyBookingEndsAt: new Date('2027-05-05T20:59:59.000Z'),
    lastBookingDate: new Date('2027-05-15T00:00:00.000Z'),
    eidDate: new Date('2027-05-16T00:00:00.000Z'),
    cancelUntilHoursBefore: 48,
    updatedById: 'c0ffee00-1111-4222-8333-444455556666',
    updatedAt: new Date('2026-12-23T12:00:00.000Z'),
    days: [
      dayRow('2027-05-16', [
        { id: 'slot-1', startMinute: 420, endMinute: 660, capacity: 30 },
        { id: 'slot-2', startMinute: 780, endMinute: 1020, capacity: 20 },
      ]),
    ],
    ...changes,
  };
}
