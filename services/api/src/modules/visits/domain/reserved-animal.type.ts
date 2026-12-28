import type { Money } from '@common/money/money';
import type { AnimalDepositMethod } from './animal-deposit-method.type';
import type { AnimalRefundStatus } from './animal-refund-status.type';
import type { ReservedAnimalCancelReason } from './reserved-animal-cancel-reason.type';
import type { ReservedAnimalStatus } from './reserved-animal-status.type';

/**
 * An animal a vendor registered for a customer after a farm visit (table
 * `reserved_animals`, animals.md). Its status changes only through
 * `ReservedAnimalStateMachine`.
 */
export type ReservedAnimal = Readonly<{
  id: string;
  /** Sequential; shown as `AN-` + 6 digits. */
  number: number;
  bookingId: string;
  vendorId: string;
  userId: string;
  productId: string;
  sizeId: string;
  tagNumber: string;
  /** Null when the vendor didn't enter it. */
  weightKg: number | null;
  /** Null when the vendor didn't enter it. */
  ageMonths: number | null;
  /** Null without a photo. */
  photoMediaId: string | null;
  agreedPrice: Money;
  deposit: Money;
  /** Fixed at registration (`animalVisitCredit`). */
  visitFeeCredit: Money;
  /** The booking whose fee this animal took as credit; null when it took none. */
  creditedBookingId: string | null;
  /** Null when the deposit is 0. */
  depositDueAt: Date | null;
  /** Null until the deposit is paid (and for a deposit of 0). */
  depositPaidWith: AnimalDepositMethod | null;
  /** Null unless a vendor cancelled a paid deposit. */
  refundStatus: AnimalRefundStatus | null;
  /** Set once the due-soon notice went out. */
  dueSoonNotifiedAt: Date | null;
  status: ReservedAnimalStatus;
  /** Null unless cancelled. */
  cancelReason: ReservedAnimalCancelReason | null;
  /** Null unless the vendor cancelled. */
  cancelNote: string | null;
  /** Null unless scheduled: the current schedule order. */
  orderId: string | null;
  /** Null unless linked to an occasion request. */
  occasionRequestId: string | null;
  registeredAt: Date;
  depositPaidAt: Date | null;
  /** Null unless scheduled. */
  scheduledAt: Date | null;
  slaughteredAt: Date | null;
  cancelledAt: Date | null;
  updatedAt: Date;
}>;
