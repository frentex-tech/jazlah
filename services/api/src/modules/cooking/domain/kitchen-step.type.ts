import type { CookingJobAction } from './cooking-job-action.type';

/** A kitchen's own step on its job (contract kitchens.md §3): the meat received, cooking started, both at once. */
export type KitchenStep = Extract<
  CookingJobAction,
  'received' | 'cooking' | 'start'
>;
