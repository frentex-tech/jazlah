import type { CookingJobStatus } from './cooking-job-status.type';
import type { CookingStage } from './cooking-stage.type';
import type { KitchenBoardColumn } from './kitchen-board-column.type';

/** The kitchen board column of each status (contract kitchens.md §3.2); null: on no board. */
export const KITCHEN_BOARD_COLUMN_OF: Readonly<
  Record<CookingJobStatus, KitchenBoardColumn | null>
> = {
  unassigned: null,
  assigned: 'new',
  meat_preparing: 'new',
  meat_sent: 'new',
  received: 'new',
  cooking: 'cooking',
  ready: 'ready',
  picked_up: 'handed_over',
  cancelled: null,
};

/** The customer's step of each status (§3.2). */
export const COOKING_STAGE_OF: Readonly<
  Record<CookingJobStatus, CookingStage>
> = {
  unassigned: 'preparing',
  assigned: 'preparing',
  meat_preparing: 'preparing',
  meat_sent: 'at_kitchen',
  received: 'at_kitchen',
  cooking: 'cooking',
  ready: 'ready',
  picked_up: 'on_the_way',
  cancelled: 'cancelled',
};

/** The admin KPI group of each status (§3.2); null: in none. */
export const COOKING_KPI_GROUP_OF: Readonly<
  Record<
    CookingJobStatus,
    'unassigned' | 'meatPreparing' | 'atKitchen' | 'readyForPickup' | null
  >
> = {
  unassigned: 'unassigned',
  assigned: 'meatPreparing',
  meat_preparing: 'meatPreparing',
  meat_sent: 'atKitchen',
  received: 'atKitchen',
  cooking: 'atKitchen',
  ready: 'readyForPickup',
  picked_up: null,
  cancelled: null,
};
