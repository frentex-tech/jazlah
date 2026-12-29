import { Money } from '@common/money/money';
import type { ReservedAnimal as ReservedAnimalRow } from '@infra/database/generated/prisma/client';
import { ANIMAL_DEPOSIT_METHODS } from '../domain/animal-deposit-methods.constants';
import type { AnimalDepositMethod } from '../domain/animal-deposit-method.type';
import type { AnimalRefundStatus } from '../domain/animal-refund-status.type';
import type { NewReservedAnimal } from '../domain/new-reserved-animal.type';
import type { ReservedAnimal } from '../domain/reserved-animal.type';

/** A `reserved_animals` row as the domain's animal. Text columns outside their values are a broken row: INTERNAL_ERROR. */
export function toReservedAnimal(row: ReservedAnimalRow): ReservedAnimal {
  return {
    id: row.id,
    number: row.number,
    bookingId: row.bookingId,
    vendorId: row.vendorId,
    userId: row.userId,
    productId: row.productId,
    sizeId: row.sizeId,
    tagNumber: row.tagNumber,
    weightKg: row.weightKg === null ? null : row.weightKg.toNumber(),
    ageMonths: row.ageMonths,
    photoMediaId: row.photoMediaId,
    agreedPrice: Money.of(row.agreedPriceHalalas),
    deposit: Money.of(row.depositHalalas),
    visitFeeCredit: Money.of(row.visitFeeCreditHalalas),
    creditedBookingId: row.creditedBookingId,
    depositDueAt: row.depositDueAt,
    depositPaidWith: toDepositMethod(row.depositPaidWith),
    refundStatus: toRefundStatus(row.refundStatus),
    dueSoonNotifiedAt: row.dueSoonNotifiedAt,
    status: row.status,
    cancelReason: row.cancelReason,
    cancelNote: row.cancelNote,
    orderId: row.orderId,
    occasionRequestId: row.occasionRequestId,
    registeredAt: row.registeredAt,
    depositPaidAt: row.depositPaidAt,
    scheduledAt: row.scheduledAt,
    slaughteredAt: row.slaughteredAt,
    cancelledAt: row.cancelledAt,
    updatedAt: row.updatedAt,
  };
}

/** The columns an animal writes (create and save alike); the id, number and timestamps are the database's. */
export function toReservedAnimalData(animal: NewReservedAnimal) {
  return {
    bookingId: animal.bookingId,
    vendorId: animal.vendorId,
    userId: animal.userId,
    productId: animal.productId,
    sizeId: animal.sizeId,
    tagNumber: animal.tagNumber,
    weightKg: animal.weightKg,
    ageMonths: animal.ageMonths,
    photoMediaId: animal.photoMediaId,
    agreedPriceHalalas: animal.agreedPrice.halalas,
    depositHalalas: animal.deposit.halalas,
    visitFeeCreditHalalas: animal.visitFeeCredit.halalas,
    creditedBookingId: animal.creditedBookingId,
    depositDueAt: animal.depositDueAt,
    depositPaidWith: animal.depositPaidWith,
    refundStatus: animal.refundStatus,
    dueSoonNotifiedAt: animal.dueSoonNotifiedAt,
    status: animal.status,
    cancelReason: animal.cancelReason,
    cancelNote: animal.cancelNote,
    orderId: animal.orderId,
    occasionRequestId: animal.occasionRequestId,
    registeredAt: animal.registeredAt,
    depositPaidAt: animal.depositPaidAt,
    scheduledAt: animal.scheduledAt,
    slaughteredAt: animal.slaughteredAt,
    cancelledAt: animal.cancelledAt,
  };
}

function toDepositMethod(value: string | null): AnimalDepositMethod | null {
  if (value === null) return null;
  const method = ANIMAL_DEPOSIT_METHODS.find((m) => m === value);
  if (method === undefined) {
    throw new Error(`Deposit method outside its values: ${value}`);
  }
  return method;
}

function toRefundStatus(value: string | null): AnimalRefundStatus | null {
  if (value === null || value === 'pending' || value === 'refunded') {
    return value;
  }
  throw new Error(`Refund status outside its values: ${value}`);
}
