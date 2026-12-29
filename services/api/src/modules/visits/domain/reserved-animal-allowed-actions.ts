import type { ReservedAnimalActionContext } from './reserved-animal-action-context.type';
import type { ReservedAnimalCustomerAction } from './reserved-animal-customer-action.type';
import type { ReservedAnimalStatus } from './reserved-animal-status.type';

/**
 * The customer's `allowedActions` (animals.md §2.2), in order. A pending card/mada deposit
 * changes nothing (C9: `pay_deposit` stays to resume or restart it). `link_occasion` needs
 * a platform-vendor animal (D7), the `occasions` flag (C11) and an open request (A2).
 */
export function reservedAnimalAllowedActions(
  status: ReservedAnimalStatus,
  context: ReservedAnimalActionContext,
): ReservedAnimalCustomerAction[] {
  if (status === 'reserved') return ['pay_deposit', 'cancel'];
  if (status !== 'deposit_paid') return [];
  const linkable =
    context.vendorIsPlatform &&
    context.occasionsFlagOn &&
    context.hasLinkableOccasionRequest;
  return linkable
    ? ['schedule', 'link_occasion', 'cancel']
    : ['schedule', 'cancel'];
}
