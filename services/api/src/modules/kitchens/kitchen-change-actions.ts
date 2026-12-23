import { KITCHENS_AUDIT } from './kitchen-audit-actions.constants';
import type { KitchenStatus } from './kitchen-status.type';

type KitchenAuditAction = (typeof KITCHENS_AUDIT)[keyof typeof KITCHENS_AUDIT];

/**
 * The audit actions of a kitchen change: `updated` when a field other than the status is
 * sent, then `paused` or `resumed` when the status changes; nothing for a status sent
 * unchanged and nothing else.
 */
export function kitchenChangeActions(
  changedFields: readonly string[],
  before: KitchenStatus,
  after: KitchenStatus,
): KitchenAuditAction[] {
  return [
    ...(changedFields.some((field) => field !== 'status')
      ? [KITCHENS_AUDIT.kitchenUpdated]
      : []),
    ...(before === after
      ? []
      : [
          after === 'paused'
            ? KITCHENS_AUDIT.kitchenPaused
            : KITCHENS_AUDIT.kitchenResumed,
        ]),
  ];
}
