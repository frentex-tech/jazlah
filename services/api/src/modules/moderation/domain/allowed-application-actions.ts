import type { SellerApplicationStatus } from './seller-application-status.type';

/** A seller application's `allowedActions` (contract §5.2): both while pending, none once decided. */
export function allowedApplicationActions(
  status: SellerApplicationStatus,
): ('approve' | 'reject')[] {
  return status === 'pending' ? ['approve', 'reject'] : [];
}
