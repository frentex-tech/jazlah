import type { ReservedAnimalView } from '../application/reserved-animal-view.type';
import { reservedAnimalVendorActions } from '../domain/reserved-animal-vendor-actions';
import type { VendorReservedAnimalResponseDto } from './dto/vendor-reserved-animal-response.dto';
import { toReservedAnimalSharedResponse } from './to-reserved-animal-shared-response';

/** An animal as its vendor sees it (animals.md §3.2): with the customer, the phone in full. */
export function toVendorReservedAnimalResponse(
  view: ReservedAnimalView,
): VendorReservedAnimalResponseDto {
  const payment = view.depositPayment;
  const customer = view.customer;
  return {
    ...toReservedAnimalSharedResponse(view),
    customer: {
      id: view.animal.userId,
      name: customer?.name ?? null,
      // An animal's user always has an account phone (users.phone is required).
      phone: customer?.phone ?? '',
    },
    depositPayment:
      payment === null
        ? null
        : {
            id: payment.id,
            method: payment.method,
            status: payment.status,
            amountHalalas: payment.amount.halalas,
            createdAt: payment.createdAt,
          },
    vendorAllowedActions: reservedAnimalVendorActions(view.animal.status),
  };
}
