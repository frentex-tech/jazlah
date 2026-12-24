/**
 * What an admin or a kitchen asks of a cooking job, named as the route's last segment
 * (`details.action` of COOKING_JOB_TRANSITION_NOT_ALLOWED): an admin's `assign` and
 * `meat-sent` and `reschedule`, the kitchen's `received`, `cooking`, `start`, `ready` and
 * `request-courier`.
 */
export type CookingJobAction =
  | 'assign'
  | 'meat-sent'
  | 'reschedule'
  | 'received'
  | 'cooking'
  | 'start'
  | 'ready'
  | 'request-courier';
