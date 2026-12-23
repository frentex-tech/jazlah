import type { OCCASION_REQUEST_STATUSES } from './occasion-request-statuses.constants';

export type OccasionRequestStatus = (typeof OCCASION_REQUEST_STATUSES)[number];
