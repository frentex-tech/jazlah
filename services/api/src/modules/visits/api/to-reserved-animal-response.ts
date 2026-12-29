import type { ReservedAnimalView } from '../application/reserved-animal-view.type';
import type { ReservedAnimalResponseDto } from './dto/reserved-animal-response.dto';
import { toReservedAnimalSharedResponse } from './to-reserved-animal-shared-response';

/** An animal as its customer sees it (animals.md §3.1). */
export function toReservedAnimalResponse(
  view: ReservedAnimalView,
): ReservedAnimalResponseDto {
  const payment = view.depositPayment;
  const methods = view.paymentMethods;
  return {
    ...toReservedAnimalSharedResponse(view),
    depositPayment:
      payment === null
        ? null
        : {
            id: payment.id,
            method: payment.method,
            status: payment.status,
            amountHalalas: payment.amount.halalas,
            nextAction: payment.nextAction,
            createdAt: payment.createdAt,
          },
    paymentPending: payment?.status === 'initiated',
    paymentMethods:
      methods === null
        ? null
        : {
            items: methods.items.map((item) => ({ ...item })),
            walletBalanceHalalas: methods.walletBalance.halalas,
            totalHalalas: methods.total.halalas,
          },
    allowedActions: [...view.allowedActions],
  };
}
