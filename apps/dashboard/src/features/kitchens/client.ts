import { ApiError, failedState } from '@/lib/panel-fetch';

/** What a failed load shows: also `off` when the `kitchens` flag was switched off meanwhile (FEATURE_DISABLED, the 404 page). */
export const failedOf = (e: unknown): 'denied' | 'soon' | 'error' | 'off' => (codeOf(e) === 'FEATURE_DISABLED' ? 'off' : failedState(e));
export const codeOf = (e: unknown) => (e instanceof ApiError ? e.code : '');
/** `details.field` of a 409/404 (`ar` | `en`, `zoneIds` | `dishIds`). */
export const detailField = (e: unknown) => {
  const d = e instanceof ApiError ? (e.details as { field?: unknown } | undefined) : undefined;
  return typeof d?.field === 'string' ? d.field : undefined;
};
