import type { PaymentAttempt } from '@modules/payments';
import { ApplyOccasionPaymentCaptureUseCase } from './apply-occasion-payment-capture.use-case';
import { occasionTestKit } from './occasion-test-kit.fake';

function setUp() {
  const kit = occasionTestKit();
  const useCase = new ApplyOccasionPaymentCaptureUseCase(
    kit.requests,
    kit.settings,
    kit.clock,
  );
  const captured = (part: 'deposit' | 'balance' | 'full') =>
    // a unit test's partial double: the use case reads only these two fields
    ({ orderId: 'order-1', occasionPart: part }) as PaymentAttempt;
  return { ...kit, useCase, captured };
}

describe('ApplyOccasionPaymentCaptureUseCase', () => {
  it('moves Ex A to deposit_paid once, with the balance due at the start of the day before in Riyadh', async () => {
    const { useCase, seed, captured, requests } = setUp();
    const request = await seed({ status: 'accepted', orderId: 'order-1' });
    await useCase.captured(captured('deposit'));
    await useCase.captured(captured('deposit'));
    const stored = await requests.findForAdmin(request.id);
    expect(stored).toMatchObject({
      status: 'deposit_paid',
      depositPaidAt: new Date('2027-01-04T09:00:00Z'),
      balanceDueAt: new Date('2027-01-12T21:00:00Z'),
    });
    expect(
      stored?.events.filter((e) => e.kind === 'deposit_paid'),
    ).toHaveLength(1);
  });

  it('schedules a deposit of 100% with no balance due (QA P-8)', async () => {
    const { useCase, seed, captured, requests } = setUp();
    const request = await seed({
      status: 'accepted',
      orderId: 'order-1',
      depositPct: 100,
    });
    await useCase.captured(captured('deposit'));
    expect(await requests.findForAdmin(request.id)).toMatchObject({
      status: 'scheduled',
      depositPaidAt: new Date('2027-01-04T09:00:00Z'),
      balanceDueAt: null,
    });
  });

  it('dues a balance at once when the day before has passed', async () => {
    const { useCase, seed, captured, requests, clock } = setUp();
    const request = await seed({ status: 'accepted', orderId: 'order-1' });
    clock.set(new Date('2027-01-13T10:00:00Z'));
    await useCase.captured(captured('deposit'));
    expect((await requests.findForAdmin(request.id))?.balanceDueAt).toEqual(
      new Date('2027-01-13T10:00:00Z'),
    );
  });

  it('schedules on the balance (online) and on the full payment', async () => {
    const { useCase, seed, captured, requests } = setUp();
    const paid = await seed({ status: 'deposit_paid', orderId: 'order-1' });
    await useCase.captured(captured('balance'));
    expect(await requests.findForAdmin(paid.id)).toMatchObject({
      status: 'scheduled',
      balanceMethod: 'online',
    });
    const kit = setUp();
    const accepted = await kit.seed({ status: 'accepted', orderId: 'order-1' });
    await kit.useCase.captured(kit.captured('full'));
    const full = await kit.requests.findForAdmin(accepted.id);
    expect(full?.status).toBe('scheduled');
    expect(full?.events.at(-1)?.kind).toBe('paid_full');
  });

  it('ignores a payment of no request or of no part', async () => {
    const { useCase, seed, requests } = setUp();
    const request = await seed({ status: 'accepted', orderId: 'order-1' });
    await useCase.captured({
      orderId: 'order-1',
      occasionPart: undefined,
    } as PaymentAttempt);
    await useCase.captured({
      orderId: 'order-9',
      occasionPart: 'deposit',
    } as PaymentAttempt);
    expect((await requests.findForAdmin(request.id))?.status).toBe('accepted');
  });
});
