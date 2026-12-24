import { Money } from '@common/money/money';
import type { PaymentAttempt } from '@modules/payments';
import { ReadCardPaidUseCase } from './read-card-paid.use-case';

const captured = (id: string, amount: number): PaymentAttempt => ({
  id,
  orderId: 'order-1',
  charityContributionId: null,
  provider: 'fake',
  method: 'mada',
  amount: Money.of(amount),
  status: 'captured',
  providerRef: `ref-${id}`,
  redirectUrl: null,
  createdAt: new Date('2027-01-04T09:00:00Z'),
});

describe('ReadCardPaidUseCase', () => {
  it('sums the captured payments gross, leaving out one captured late and being refunded whole', async () => {
    const useCase = new ReadCardPaidUseCase({
      capturedOfOrder: () =>
        Promise.resolve([
          captured('deposit', 90_750),
          captured('balance', 211_750),
          captured('late', 211_750),
        ]),
      hasPendingRefund: (id) => Promise.resolve(id === 'late'),
    });
    expect(await useCase.execute('order-1')).toEqual(Money.of(302_500));
  });

  it('is zero with nothing captured', async () => {
    const useCase = new ReadCardPaidUseCase({
      capturedOfOrder: () => Promise.resolve([]),
      hasPendingRefund: () => Promise.resolve(false),
    });
    expect(await useCase.execute('order-1')).toEqual(Money.zero());
  });
});
