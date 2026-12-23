import type { OCCASION_ACTIONS } from './occasion-actions.constants';

export type OccasionCustomerAction = (typeof OCCASION_ACTIONS.customer)[number];
