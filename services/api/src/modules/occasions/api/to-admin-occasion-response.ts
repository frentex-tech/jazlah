import type { AdminOccasionView } from '../application/admin-occasion-view.type';
import { allowedOccasionActions } from '../domain/occasion-request.state-machine';
import type { AdminOccasionResponseDto } from './dto/admin-occasion-response.dto';
import type { OccasionResponseDto } from './dto/occasion-response.dto';
import { toOccasionResponse } from './to-occasion-response';

/** The customer detail's fields the admin detail leaves out (contract §5.2) or replaces. */
type CustomerOnly =
  'paymentMethods' | 'refundOnCancelHalalas' | 'allowedActions';

/**
 * The admin detail (contract §5.2): the customer detail (`toOccasionResponse`) but
 * `refundOnCancelHalalas` and `paymentMethods`, plus the customer, `quote.quotedBy` and
 * the admin actions.
 */
export function toAdminOccasionResponse(
  view: AdminOccasionView,
): AdminOccasionResponseDto {
  const { request, now, actorNames } = view;
  const detail: Omit<OccasionResponseDto, CustomerOnly> &
    Partial<Pick<OccasionResponseDto, CustomerOnly>> = toOccasionResponse(view);
  delete detail.paymentMethods;
  delete detail.refundOnCancelHalalas;
  delete detail.allowedActions;
  const { quote } = detail;
  const quotedById = request.quotedById;
  return {
    ...detail,
    customer: view.customer,
    quote:
      quote === null
        ? null
        : {
            ...quote,
            quotedBy:
              quotedById === null
                ? null
                : { id: quotedById, name: actorNames.get(quotedById) ?? null },
          },
    allowedActions: allowedOccasionActions(request, 'admin', now),
  };
}
