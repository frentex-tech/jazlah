import type { OccasionDay } from './occasion-day.type';

/** The days a request can choose, from `earliestDate` to the end of the horizon. */
export type OccasionAvailability = Readonly<{
  /** Null when the earliest day falls past the horizon (then `days` is empty). */
  earliestDate: string | null;
  days: readonly OccasionDay[];
}>;
