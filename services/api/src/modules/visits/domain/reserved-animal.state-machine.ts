import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { animalVisitCredit } from './animal-visit-credit';
import type { AnimalDepositMethod } from './animal-deposit-method.type';
import type { NewReservedAnimal } from './new-reserved-animal.type';
import type { ReservedAnimal } from './reserved-animal.type';
import type { ReservedAnimalRegistration } from './reserved-animal-registration.type';
import type { ReservedAnimalStatus } from './reserved-animal-status.type';

const HOUR_MS = 3_600_000;

/**
 * The animal's transitions (animals.md §2.1), the only place its status changes. Each
 * answers the animal after the move, or throws ANIMAL_STATUS_CONFLICT (`details.status`)
 * from any other status. Time comes in as `now`; the caller locks the row first
 * (`ReservedAnimalRepository.lockForWrite`) and saves the answer.
 */
export class ReservedAnimalStateMachine {
  /**
   * The vendor registers an animal. With a deposit it starts `reserved`, due
   * `depositPayHours` from now; a deposit of 0 skips that step (`deposit_paid` now, no due
   * time). The visit-fee credit is capped (A1) and claims the booking only when above 0.
   * Throws ANIMAL_DEPOSIT_TOO_HIGH when the deposit is above the agreed price.
   */
  static register(
    input: ReservedAnimalRegistration,
    now: Date,
  ): NewReservedAnimal {
    const { bookingFeeCredit, depositPayHours, ...fields } = input;
    if (input.deposit.isGreaterThan(input.agreedPrice)) {
      throw new AppError(ErrorCode.ANIMAL_DEPOSIT_TOO_HIGH);
    }
    const credit = animalVisitCredit(
      bookingFeeCredit,
      input.agreedPrice,
      input.deposit,
    );
    const noDeposit = input.deposit.equals(Money.zero());
    return {
      ...fields,
      visitFeeCredit: credit,
      creditedBookingId: credit.isGreaterThan(Money.zero())
        ? input.bookingId
        : null,
      depositDueAt: noDeposit
        ? null
        : new Date(now.getTime() + depositPayHours * HOUR_MS),
      depositPaidWith: null,
      refundStatus: null,
      dueSoonNotifiedAt: null,
      status: noDeposit ? 'deposit_paid' : 'reserved',
      cancelReason: null,
      cancelNote: null,
      orderId: null,
      occasionRequestId: null,
      registeredAt: now,
      depositPaidAt: noDeposit ? now : null,
      scheduledAt: null,
      slaughteredAt: null,
      cancelledAt: null,
    };
  }

  /** `reserved` → `deposit_paid`: the deposit was captured (a wallet payment at once, a card/mada one by the webhook). */
  static depositCaptured(
    animal: ReservedAnimal,
    method: AnimalDepositMethod,
    now: Date,
  ): ReservedAnimal {
    assertFrom(animal, ['reserved']);
    return {
      ...animal,
      status: 'deposit_paid',
      depositPaidWith: method,
      depositPaidAt: now,
    };
  }

  /** `reserved` → `cancelled` (`deposit_expired`), only once `now` reached `depositDueAt` (the job). */
  static expireDeposit(animal: ReservedAnimal, now: Date): ReservedAnimal {
    if (
      animal.status !== 'reserved' ||
      animal.depositDueAt === null ||
      now.getTime() < animal.depositDueAt.getTime()
    ) {
      throw conflict(animal);
    }
    return cancel(animal, 'deposit_expired', null, now);
  }

  /** `reserved`/`deposit_paid` → `cancelled` (`customer_cancelled`). A paid deposit is forfeited: no refund. */
  static cancelByCustomer(animal: ReservedAnimal, now: Date): ReservedAnimal {
    assertFrom(animal, ['reserved', 'deposit_paid']);
    return cancel(animal, 'customer_cancelled', null, now);
  }

  /**
   * `reserved`/`deposit_paid` → `cancelled` (`vendor_cancelled`) with the vendor's note. A
   * paid deposit is refunded in full: `refundStatus` is `refunded` for a wallet deposit
   * (credited at once) and `pending` for card/mada (the provider refund follows).
   */
  static cancelByVendor(
    animal: ReservedAnimal,
    note: string,
    now: Date,
  ): ReservedAnimal {
    assertFrom(animal, ['reserved', 'deposit_paid']);
    const paidWith = animal.depositPaidWith;
    return {
      ...cancel(animal, 'vendor_cancelled', note, now),
      refundStatus:
        paidWith === null
          ? null
          : paidWith === 'wallet'
            ? 'refunded'
            : 'pending',
    };
  }

  /** A vendor-cancelled card/mada deposit's refund went through: `refundStatus` `pending` → `refunded` (the status stays `cancelled`). */
  static depositRefunded(animal: ReservedAnimal): ReservedAnimal {
    if (animal.status !== 'cancelled' || animal.refundStatus !== 'pending') {
      throw conflict(animal);
    }
    return { ...animal, refundStatus: 'refunded' };
  }

  /** `deposit_paid` → `scheduled` with the schedule order. */
  static schedule(
    animal: ReservedAnimal,
    orderId: string,
    now: Date,
  ): ReservedAnimal {
    assertFrom(animal, ['deposit_paid']);
    return { ...animal, status: 'scheduled', orderId, scheduledAt: now };
  }

  /**
   * `scheduled` → `deposit_paid`: the order expired unpaid or was cancelled before
   * slaughter. The order leaves (`previousOrderIds` keeps it); deposit and credit stay.
   */
  static orderReleased(animal: ReservedAnimal): ReservedAnimal {
    assertFrom(animal, ['scheduled']);
    return {
      ...animal,
      status: 'deposit_paid',
      orderId: null,
      scheduledAt: null,
    };
  }

  /** `scheduled`/`linked_occasion` → `slaughtered` (final): the order was slaughtered, delivered or collected. */
  static markSlaughtered(animal: ReservedAnimal, now: Date): ReservedAnimal {
    assertFrom(animal, ['scheduled', 'linked_occasion']);
    return { ...animal, status: 'slaughtered', slaughteredAt: now };
  }

  /** `deposit_paid` → `linked_occasion` with the request (the caller checks D7, A2 and C11). */
  static linkOccasion(
    animal: ReservedAnimal,
    occasionRequestId: string,
  ): ReservedAnimal {
    assertFrom(animal, ['deposit_paid']);
    return { ...animal, status: 'linked_occasion', occasionRequestId };
  }

  /** `linked_occasion` → `deposit_paid`: the request was cancelled or expired before slaughter (C10). */
  static occasionReleased(animal: ReservedAnimal): ReservedAnimal {
    assertFrom(animal, ['linked_occasion']);
    return { ...animal, status: 'deposit_paid', occasionRequestId: null };
  }
}

function conflict(animal: ReservedAnimal): AppError {
  return new AppError(ErrorCode.ANIMAL_STATUS_CONFLICT, {
    details: { status: animal.status },
  });
}

function assertFrom(
  animal: ReservedAnimal,
  from: readonly ReservedAnimalStatus[],
): void {
  if (!from.includes(animal.status)) throw conflict(animal);
}

function cancel(
  animal: ReservedAnimal,
  reason: NonNullable<ReservedAnimal['cancelReason']>,
  note: string | null,
  now: Date,
): ReservedAnimal {
  return {
    ...animal,
    status: 'cancelled',
    cancelReason: reason,
    cancelNote: note,
    cancelledAt: now,
  };
}
