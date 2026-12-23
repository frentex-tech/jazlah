import type { ADHA_FILL_STATUSES } from './adha-fill-statuses.constants';

/** `available`, `almost_full` or `full`. */
export type AdhaFillStatus = (typeof ADHA_FILL_STATUSES)[number];
