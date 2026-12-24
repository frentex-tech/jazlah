import type { OccasionActionContext } from './occasion-action-context.type';
import type { OccasionRequest } from './occasion-request.type';
import { assertOccasionAction } from './occasion-request.state-machine';
import type { OccasionRequestTransition } from './occasion-request-transition.type';

/** The customer pays the balance in cash (contract §5.1): `deposit_paid` → `scheduled`, `balanceMethod: cod`. */
export function chooseOccasionCodBalance(
  request: OccasionRequest,
  now: Date,
  context: OccasionActionContext,
): OccasionRequestTransition {
  assertOccasionAction(request, 'choose_cod_balance', 'customer', now, context);
  return {
    request: {
      ...request,
      status: 'scheduled',
      balanceMethod: 'cod',
      updatedAt: now,
    },
    event: {
      kind: 'balance_cod',
      actorType: 'customer',
      actorId: request.userId,
      note: null,
      at: now,
    },
  };
}
