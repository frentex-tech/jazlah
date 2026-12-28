import { ORDER_STATUSES } from '@modules/orders';
import type { ReservedAnimalView } from '../application/reserved-animal-view.type';
import { animalRemainingBeforeFees } from '../domain/animal-remaining-before-fees';
import { formatAnimalNumber } from '../domain/format-animal-number';
import type { ReservedAnimalResponseDto } from './dto/reserved-animal-response.dto';
import type { VendorReservedAnimalResponseDto } from './dto/vendor-reserved-animal-response.dto';

/** The fields both audiences' animal responses share (animals.md §3.1, §3.2). */
export type SharedAnimalFields = Omit<
  ReservedAnimalResponseDto & VendorReservedAnimalResponseDto,
  | 'depositPayment'
  | 'paymentPending'
  | 'paymentMethods'
  | 'allowedActions'
  | 'customer'
  | 'vendorAllowedActions'
>;

/** What both audiences see of an animal; the caller adds its own fields. */
export function toReservedAnimalSharedResponse(
  view: ReservedAnimalView,
): SharedAnimalFields {
  const { animal } = view;
  return {
    id: animal.id,
    number: formatAnimalNumber(animal.number),
    status: animal.status,
    bookingId: animal.bookingId,
    vendor: {
      id: view.vendor.id,
      nameAr: view.vendor.name.ar,
      nameEn: view.vendor.name.en,
      isPlatform: view.vendor.isPlatform,
    },
    product: {
      id: view.product.id,
      nameAr: view.product.name.ar,
      nameEn: view.product.name.en,
      imageUrl: view.product.imageUrl,
    },
    size: {
      id: view.size.id,
      nameAr: view.size.name.ar,
      nameEn: view.size.name.en,
    },
    tagNumber: animal.tagNumber,
    weightKg: animal.weightKg,
    ageMonths: animal.ageMonths,
    photo: view.photo,
    agreedPriceHalalas: animal.agreedPrice.halalas,
    depositHalalas: animal.deposit.halalas,
    visitFeeCreditHalalas: animal.visitFeeCredit.halalas,
    remainingBeforeFeesHalalas: animalRemainingBeforeFees(animal).halalas,
    depositDueAt: animal.depositDueAt,
    depositPaidWith: animal.depositPaidWith,
    refundStatus: animal.refundStatus,
    order:
      view.order === null
        ? null
        : {
            id: view.order.id,
            number: view.order.number,
            status: toOrderStatus(view.order.status),
            fulfilmentDate: view.order.fulfilmentDate,
            expiresAt: view.order.expiresAt,
          },
    occasionRequestId: animal.occasionRequestId,
    cancelReason: animal.cancelReason,
    cancelNote: animal.cancelNote,
    registeredAt: animal.registeredAt,
    depositPaidAt: animal.depositPaidAt,
    scheduledAt: animal.scheduledAt,
    slaughteredAt: animal.slaughteredAt,
    cancelledAt: animal.cancelledAt,
    updatedAt: animal.updatedAt,
  };
}

function toOrderStatus(value: string): (typeof ORDER_STATUSES)[number] {
  const status = ORDER_STATUSES.find((s) => s === value);
  if (status === undefined) throw new Error(`Unknown order status: ${value}`);
  return status;
}
