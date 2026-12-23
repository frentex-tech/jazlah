import type { OCCASION_ACTIONS } from './occasion-actions.constants';

export type OccasionAdminAction = (typeof OCCASION_ACTIONS.admin)[number];
