import type { OccasionDayRules } from '../domain/occasion-day-rules.type';
import type { OccasionOperations } from '../domain/occasion-operations.type';
import type { OccasionSettings } from '../domain/occasion-settings.type';

/** The day rules of a fulfilment now, with the settings they were read from (`readOccasionDayRules`). */
export type OccasionDayRulesView = Readonly<{
  rules: OccasionDayRules;
  operations: OccasionOperations;
  settings: OccasionSettings;
}>;
