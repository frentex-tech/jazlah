import type { OccasionSettings } from './occasion-settings.type';

/** The rules the migration seeds (contract §9), used until the singleton row is read. */
export const DEFAULT_OCCASION_SETTINGS: OccasionSettings = {
  depositPct: 30,
  reviewThresholdCarcasses: 5,
  reviewThresholdHalalas: 1_000_000,
  balanceDueDaysBefore: 1,
  quoteValidityHours: 48,
  carcassesPerDay: 20,
  arrivalWindows: [
    { start: '08:00', end: '10:00' },
    { start: '12:00', end: '14:00' },
    { start: '17:00', end: '19:00' },
  ],
  productIds: [],
};
