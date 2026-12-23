/**
 * A cooking job's statuses (enum `cooking_job_status`, contract kitchens.md §2.2, §3): one
 * job per confirmed cooking order, moved only by its state machine (KIT-API-2).
 */
export const COOKING_JOB_STATUSES = [
  'unassigned',
  'assigned',
  'meat_preparing',
  'meat_sent',
  'received',
  'cooking',
  'ready',
  'picked_up',
  'cancelled',
] as const;

/** The kitchen board's columns (§3.2); `unassigned` and `cancelled` jobs are on none. */
export const KITCHEN_BOARD_COLUMNS = [
  'new',
  'cooking',
  'ready',
  'handed_over',
] as const;

/** The customer's five steps of a cooking order (§3.2), plus `cancelled`. */
export const COOKING_STAGES = [
  'preparing',
  'at_kitchen',
  'cooking',
  'ready',
  'on_the_way',
  'cancelled',
] as const;

/** Who gave the job its kitchen (enum `cooking_assigned_by`). */
export const COOKING_ASSIGNED_BY = ['auto', 'admin'] as const;
