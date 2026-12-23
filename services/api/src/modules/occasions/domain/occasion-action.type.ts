import type { OCCASION_ACTIONS } from './occasion-actions.constants';

/** Any action of the state machine, whoever takes it. */
export type OccasionAction =
  (typeof OCCASION_ACTIONS)[keyof typeof OCCASION_ACTIONS][number];
