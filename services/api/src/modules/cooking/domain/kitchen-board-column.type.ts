import type { KITCHEN_BOARD_COLUMNS } from './cooking-job-lookups.constants';

/** One of `KITCHEN_BOARD_COLUMNS`. */
export type KitchenBoardColumn = (typeof KITCHEN_BOARD_COLUMNS)[number];
