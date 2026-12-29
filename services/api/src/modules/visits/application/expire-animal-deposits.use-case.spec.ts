import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import { animalDepositTestKit } from './animal-deposit-test-kit.fake';
import { ExpireAnimalDepositsUseCase } from './expire-animal-deposits.use-case';

function setUp(visits = true) {
  const kit = animalDepositTestKit(new FakePaymentProvider());
  const expire = new ExpireAnimalDepositsUseCase(
    { isEnabled: () => Promise.resolve(visits) },
    kit.deadlines,
    kit.animals,
    kit.payments,
    kit.notices,
    { depositPayHours: () => Promise.resolve(48) },
    kit.transactions,
    kit.clock,
    kit.earnings,
  );
  return { kit, expire };
}

describe('ExpireAnimalDepositsUseCase', () => {
  it('cancels a due animal once, with its open payment, when run twice', async () => {
    const { kit, expire } = setUp();
    const animal = await kit.seed();
    const { payment } = await kit.pay.execute({
      userId: 'user-1',
      animalId: animal.id,
      idempotencyKey: 'key-1',
      method: 'mada',
      channel: 'app',
      locale: 'ar',
    });
    kit.clock.set(new Date('2026-12-30T09:00:00Z'));
    await expire.execute();
    await expire.execute();
    expect(await kit.animals.findById(animal.id)).toMatchObject({
      status: 'cancelled',
      cancelReason: 'deposit_expired',
    });
    expect(kit.payments.moves).toEqual([
      { id: payment?.attempt.id, to: 'cancelled' },
    ]);
    expect(kit.notices.sent).toEqual([
      { kind: 'animal_deposit_expired', animalId: animal.id },
    ]);
  });

  it('leaves an animal not yet due', async () => {
    const { kit, expire } = setUp();
    const animal = await kit.seed();
    kit.clock.set(new Date('2026-12-30T08:59:59Z'));
    await expire.execute();
    expect((await kit.animals.findById(animal.id))?.status).toBe('reserved');
  });

  it('sends the due-soon notice once, within the lead (6 h at 48 h)', async () => {
    const { kit, expire } = setUp();
    const animal = await kit.seed();
    kit.clock.set(new Date('2026-12-30T02:59:00Z'));
    await expire.execute();
    expect(kit.notices.sent).toEqual([]);
    kit.clock.set(new Date('2026-12-30T03:00:00Z'));
    await expire.execute();
    kit.clock.set(new Date('2026-12-30T04:00:00Z'));
    await expire.execute();
    expect(kit.notices.sent).toEqual([
      { kind: 'animal_deposit_due_soon', animalId: animal.id },
    ]);
    expect((await kit.animals.findById(animal.id))?.dueSoonNotifiedAt).toEqual(
      new Date('2026-12-30T03:00:00Z'),
    );
  });

  it('does nothing while visits is off', async () => {
    const { kit, expire } = setUp(false);
    const animal = await kit.seed();
    kit.clock.set(new Date('2026-12-31T09:00:00Z'));
    await expire.execute();
    expect((await kit.animals.findById(animal.id))?.status).toBe('reserved');
    expect(kit.notices.sent).toEqual([]);
  });

  it('earns the vendor the credit of an expired animal (E2), never the unpaid deposit', async () => {
    const { kit, expire } = setUp();
    const plain = await kit.seed();
    const credited = await kit.animals.save({
      ...(await kit.seed()),
      visitFeeCredit: Money.of(5_000),
      creditedBookingId: 'booking-1',
    });
    kit.clock.set(new Date('2026-12-30T09:00:00Z'));
    await expire.execute();
    await expire.execute();
    expect((await kit.animals.findById(plain.id))?.status).toBe('cancelled');
    expect(kit.earnings.entries).toEqual([
      {
        referenceType: 'visit-fee-credit',
        referenceId: credited.id,
        vendorId: 'vendor-1',
        grossHalalas: 5_000,
        reference: 'AN-000002',
      },
    ]);
  });
});
