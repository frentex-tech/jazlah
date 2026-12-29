import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { CompleteVisitBookingsUseCase } from './complete-visit-bookings.use-case';
import { visitBookingTestKit } from './visit-booking-test-kit.fake';

const DAY_MS = 24 * 3_600_000;

function setUp() {
  const kit = visitBookingTestKit(new FakePaymentProvider());
  const useCase = new CompleteVisitBookingsUseCase(
    kit.bookings,
    kit.transactions,
    kit.clock,
    kit.animals,
    kit.earnings,
  );
  return { kit, useCase };
}

const feeOf = (bookingId: string, number: number, grossHalalas = 5_000) => ({
  referenceType: 'visit-fee',
  referenceId: bookingId,
  vendorId: 'vendor-1',
  grossHalalas,
  reference: `VS-${number}`,
});

describe('CompleteVisitBookingsUseCase', () => {
  it('completes past check-ins and marks bookings two days old as no-shows', async () => {
    const { kit, useCase } = setUp();
    const visited = kit.bookings.seed({
      date: '2027-01-06',
      status: 'checked_in',
    });
    const today = kit.bookings.seed({
      date: '2027-01-07',
      status: 'checked_in',
    });
    const missed = kit.bookings.seed({ date: '2027-01-05' });
    const yesterday = kit.bookings.seed({ date: '2027-01-06' });
    expect(await useCase.execute()).toBe(2);
    expect((await kit.bookings.find(visited.id))?.status).toBe('completed');
    expect((await kit.bookings.find(missed.id))?.status).toBe('no_show');
    expect((await kit.bookings.find(today.id))?.status).toBe('checked_in');
    expect((await kit.bookings.find(yesterday.id))?.status).toBe('booked');
  });

  it('earns the paid fee (E1) on completing a credit-off booking and on a no-show, not on a credit-on completion', async () => {
    const { kit, useCase } = setUp();
    const off = kit.bookings.seed({ date: '2027-01-06', status: 'checked_in' });
    const on = kit.bookings.seed({
      date: '2027-01-06',
      status: 'checked_in',
      feeCreditAvailable: true,
    });
    const missed = kit.bookings.seed({
      date: '2027-01-05',
      feeCreditAvailable: true,
    });
    const free = kit.bookings.seed({
      date: '2027-01-05',
      feeHalalas: 0,
      feePaidWith: null,
      feePaidAt: null,
    });
    await useCase.execute();
    await useCase.execute();
    expect(kit.earnings.entries).toEqual([
      feeOf(off.id, off.number),
      feeOf(missed.id, missed.number),
    ]);
    expect((await kit.bookings.find(on.id))?.status).toBe('completed');
    expect((await kit.bookings.find(free.id))?.status).toBe('no_show');
  });

  it('earns a credit-on fee once its credit lapsed unused, 7 days after completion, once over reruns', async () => {
    const { kit, useCase } = setUp();
    const now = kit.clock.now().getTime();
    const lapsed = kit.bookings.seed({
      status: 'completed',
      feeCreditAvailable: true,
      completedAt: new Date(now - 7 * DAY_MS),
    });
    const open = kit.bookings.seed({
      status: 'completed',
      feeCreditAvailable: true,
      completedAt: new Date(now - 7 * DAY_MS + 1),
    });
    const refunded = kit.bookings.seed({
      status: 'completed',
      feeCreditAvailable: true,
      completedAt: new Date(now - 8 * DAY_MS),
      refundStatus: 'refunded',
    });
    await useCase.execute();
    await useCase.execute();
    expect(kit.earnings.entries).toEqual([feeOf(lapsed.id, lapsed.number)]);
    expect([open.id, refunded.id]).not.toContain(
      kit.earnings.entries[0]?.referenceId,
    );
  });

  it('writes no lapse E1 when an animal took the credit, even a cancelled one', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed({
      status: 'completed',
      feeCreditAvailable: true,
      completedAt: new Date(kit.clock.now().getTime() - 8 * DAY_MS),
    });
    const animal = await kit.animals.create(
      ReservedAnimalStateMachine.register(
        {
          bookingId: booking.id,
          vendorId: 'vendor-1',
          userId: 'user-1',
          productId: 'product-1',
          sizeId: 'size-1',
          tagNumber: 'SA-1',
          weightKg: null,
          ageMonths: null,
          photoMediaId: null,
          agreedPrice: Money.of(210_000),
          deposit: Money.of(50_000),
          bookingFeeCredit: Money.of(5_000),
          depositPayHours: 48,
        },
        kit.clock.now(),
      ),
    );
    await kit.animals.save({ ...animal, status: 'cancelled' });
    await useCase.execute();
    expect(kit.earnings.entries).toEqual([]);
  });
});
