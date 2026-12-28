import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { RESERVED_ANIMAL_STATUSES } from './reserved-animal-statuses.constants';
import { ReservedAnimalStateMachine as M } from './reserved-animal.state-machine';
import type { ReservedAnimal } from './reserved-animal.type';
import type { ReservedAnimalRegistration } from './reserved-animal-registration.type';
import type { ReservedAnimalStatus } from './reserved-animal-status.type';

const now = new Date('2026-12-28T09:00:00.000Z');
const later = new Date('2026-12-28T10:00:00.000Z');

const registration: ReservedAnimalRegistration = {
  bookingId: 'booking-1',
  vendorId: 'vendor-1',
  userId: 'user-1',
  productId: 'product-1',
  sizeId: 'size-1',
  tagNumber: 'SA-4471',
  weightKg: 38.5,
  ageMonths: 14,
  photoMediaId: null,
  agreedPrice: Money.of(210_000),
  deposit: Money.of(50_000),
  bookingFeeCredit: Money.of(5_000),
  depositPayHours: 48,
};

function animal(
  status: ReservedAnimalStatus,
  extra: Partial<ReservedAnimal> = {},
): ReservedAnimal {
  return {
    ...M.register(registration, now),
    id: 'animal-1',
    number: 1,
    updatedAt: now,
    status,
    ...extra,
  };
}

function expectConflict(run: () => unknown, status: ReservedAnimalStatus) {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(ErrorCode.ANIMAL_STATUS_CONFLICT);
    expect((error as AppError).details).toEqual({ status });
    return;
  }
  throw new Error(`expected ANIMAL_STATUS_CONFLICT from ${status}`);
}

/** Every status outside `allowed` is refused with ANIMAL_STATUS_CONFLICT. */
function refusesOthers(
  allowed: readonly ReservedAnimalStatus[],
  move: (a: ReservedAnimal) => unknown,
) {
  for (const status of RESERVED_ANIMAL_STATUSES) {
    if (!allowed.includes(status))
      expectConflict(() => move(animal(status)), status);
  }
}

describe('ReservedAnimalStateMachine', () => {
  describe('register', () => {
    it('starts reserved, due depositPayHours later, with the capped credit claiming the booking', () => {
      const a = M.register(registration, now);
      expect(a.status).toBe('reserved');
      expect(a.depositDueAt).toEqual(new Date('2026-12-30T09:00:00.000Z'));
      expect(a.depositPaidAt).toBeNull();
      expect(a.visitFeeCredit.halalas).toBe(5_000);
      expect(a.creditedBookingId).toBe('booking-1');
      expect(a.registeredAt).toBe(now);
    });

    it('skips the deposit step for a deposit of 0', () => {
      const a = M.register({ ...registration, deposit: Money.zero() }, now);
      expect(a.status).toBe('deposit_paid');
      expect(a.depositDueAt).toBeNull();
      expect(a.depositPaidAt).toBe(now);
    });

    it('claims no booking when the capped credit is 0 (deposit = agreed)', () => {
      const a = M.register(
        { ...registration, deposit: Money.of(210_000) },
        now,
      );
      expect(a.visitFeeCredit.halalas).toBe(0);
      expect(a.creditedBookingId).toBeNull();
    });

    it('refuses a deposit above the agreed price', () => {
      expect(() =>
        M.register({ ...registration, deposit: Money.of(210_001) }, now),
      ).toThrow(new AppError(ErrorCode.ANIMAL_DEPOSIT_TOO_HIGH));
    });
  });

  describe('depositCaptured', () => {
    it('moves reserved to deposit_paid with the method', () => {
      const a = M.depositCaptured(animal('reserved'), 'mada', later);
      expect(a.status).toBe('deposit_paid');
      expect(a.depositPaidWith).toBe('mada');
      expect(a.depositPaidAt).toBe(later);
    });
    it('refuses every other status', () => {
      refusesOthers(['reserved'], (a) => M.depositCaptured(a, 'card', later));
    });
  });

  describe('expireDeposit', () => {
    const due = new Date('2026-12-30T09:00:00.000Z');
    it('cancels a reserved animal at depositDueAt', () => {
      const a = M.expireDeposit(animal('reserved'), due);
      expect(a.status).toBe('cancelled');
      expect(a.cancelReason).toBe('deposit_expired');
      expect(a.cancelledAt).toBe(due);
      expect(a.cancelNote).toBeNull();
    });
    it('refuses before depositDueAt', () => {
      expectConflict(
        () => M.expireDeposit(animal('reserved'), new Date(due.getTime() - 1)),
        'reserved',
      );
    });
    it('refuses every other status', () => {
      refusesOthers(['reserved'], (a) => M.expireDeposit(a, due));
    });
  });

  describe('cancelByCustomer', () => {
    it.each(['reserved', 'deposit_paid'] as const)(
      'cancels from %s with no refund',
      (status) => {
        const a = M.cancelByCustomer(
          animal(status, { depositPaidWith: 'mada' }),
          later,
        );
        expect(a.status).toBe('cancelled');
        expect(a.cancelReason).toBe('customer_cancelled');
        expect(a.refundStatus).toBeNull();
        expect(a.cancelledAt).toBe(later);
      },
    );
    it('refuses every other status', () => {
      refusesOthers(['reserved', 'deposit_paid'], (a) =>
        M.cancelByCustomer(a, later),
      );
    });
  });

  describe('cancelByVendor', () => {
    it.each([
      ['mada', 'pending'],
      ['card', 'pending'],
      ['wallet', 'refunded'],
    ] as const)('refunds a %s deposit: %s', (method, refundStatus) => {
      const a = M.cancelByVendor(
        animal('deposit_paid', { depositPaidWith: method }),
        'الحيوان مرض',
        later,
      );
      expect(a.status).toBe('cancelled');
      expect(a.cancelReason).toBe('vendor_cancelled');
      expect(a.cancelNote).toBe('الحيوان مرض');
      expect(a.refundStatus).toBe(refundStatus);
    });
    it('has no refund when no deposit was paid', () => {
      const a = M.cancelByVendor(animal('reserved'), 'note', later);
      expect(a.refundStatus).toBeNull();
    });
    it('refuses every other status', () => {
      refusesOthers(['reserved', 'deposit_paid'], (a) =>
        M.cancelByVendor(a, 'note', later),
      );
    });
  });

  describe('depositRefunded', () => {
    it('marks a pending deposit refund refunded', () => {
      const cancelled = M.cancelByVendor(
        animal('deposit_paid', { depositPaidWith: 'mada' }),
        'note',
        later,
      );
      expect(M.depositRefunded(cancelled)).toMatchObject({
        status: 'cancelled',
        refundStatus: 'refunded',
      });
    });
    it('refuses an animal with no pending refund', () => {
      expectConflict(
        () => M.depositRefunded(animal('deposit_paid')),
        'deposit_paid',
      );
      expectConflict(
        () =>
          M.depositRefunded(animal('cancelled', { refundStatus: 'refunded' })),
        'cancelled',
      );
    });
  });

  describe('schedule and orderReleased', () => {
    it('schedules a deposit_paid animal and releases it back', () => {
      const scheduled = M.schedule(animal('deposit_paid'), 'order-1', later);
      expect(scheduled).toMatchObject({
        status: 'scheduled',
        orderId: 'order-1',
        scheduledAt: later,
      });
      const released = M.orderReleased(scheduled);
      expect(released).toMatchObject({
        status: 'deposit_paid',
        orderId: null,
        scheduledAt: null,
      });
      expect(released.deposit.halalas).toBe(50_000);
      expect(released.visitFeeCredit.halalas).toBe(5_000);
    });
    it('refuses schedule from every other status', () => {
      refusesOthers(['deposit_paid'], (a) => M.schedule(a, 'order-1', later));
    });
    it('refuses orderReleased from every other status', () => {
      refusesOthers(['scheduled'], (a) => M.orderReleased(a));
    });
  });

  describe('markSlaughtered', () => {
    it.each(['scheduled', 'linked_occasion'] as const)(
      'is final from %s',
      (status) => {
        const a = M.markSlaughtered(animal(status), later);
        expect(a.status).toBe('slaughtered');
        expect(a.slaughteredAt).toBe(later);
      },
    );
    it('refuses every other status', () => {
      refusesOthers(['scheduled', 'linked_occasion'], (a) =>
        M.markSlaughtered(a, later),
      );
    });
  });

  describe('linkOccasion and occasionReleased', () => {
    it('links a deposit_paid animal and releases it back', () => {
      const linked = M.linkOccasion(animal('deposit_paid'), 'occasion-1');
      expect(linked).toMatchObject({
        status: 'linked_occasion',
        occasionRequestId: 'occasion-1',
      });
      expect(M.occasionReleased(linked)).toMatchObject({
        status: 'deposit_paid',
        occasionRequestId: null,
      });
    });
    it('refuses linkOccasion from every other status', () => {
      refusesOthers(['deposit_paid'], (a) => M.linkOccasion(a, 'occasion-1'));
    });
    it('refuses occasionReleased from every other status', () => {
      refusesOthers(['linked_occasion'], (a) => M.occasionReleased(a));
    });
  });
});
