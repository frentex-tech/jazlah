import { Money } from '@common/money/money';
import { orderPaidParts } from './order-paid-parts';
import type { OrderHistoryEntry } from './order-history-entry.type';
import type { Order } from './order.type';

type Parts = Pick<
  Order,
  | 'paymentMethod'
  | 'status'
  | 'total'
  | 'wallet'
  | 'walletRestored'
  | 'walletGivenBack'
>;
type Move = Pick<OrderHistoryEntry, 'from' | 'to'>;

const order = (
  paymentMethod: Parts['paymentMethod'],
  status: Parts['status'],
  total: number,
  wallet: number,
  walletRestored: number,
  walletGivenBack = 0,
): Parts => ({
  paymentMethod,
  status,
  total: Money.of(total),
  wallet: Money.of(wallet),
  walletRestored: Money.of(walletRestored),
  walletGivenBack: Money.of(walletGivenBack),
});

const halalas = (parts: ReturnType<typeof orderPaidParts>) => ({
  wallet: parts.walletPaid.halalas,
  cardOrCash: parts.cardOrCashPaid.halalas,
  givenBack: parts.walletGivenBack.halalas,
});

const CARD_PAID: Move[] = [
  { from: null, to: 'pending_payment' },
  { from: 'pending_payment', to: 'confirmed' },
];

describe('orderPaidParts', () => {
  it('a card + wallet order returned after delivery failed: the card paid, the wallet part given back is a refund (QA 0019)', () => {
    const moves: Move[] = [
      ...CARD_PAID,
      { from: 'confirmed', to: 'out_for_delivery' },
      { from: 'out_for_delivery', to: 'delivery_failed' },
      { from: 'delivery_failed', to: 'returned' },
    ];
    expect(
      halalas(
        orderPaidParts(order('mada', 'returned', 7634, 700, 700, 700), moves),
      ),
    ).toEqual({ wallet: 700, cardOrCash: 6934, givenBack: 700 });
  });

  it('a COD + wallet order the store rejected: no cash, the wallet part given back is a refund (QA 0018)', () => {
    const moves: Move[] = [
      { from: null, to: 'new' },
      { from: 'new', to: 'cancelled' },
    ];
    expect(
      halalas(
        orderPaidParts(
          order('cod', 'cancelled', 7034, 1500, 1500, 1500),
          moves,
        ),
      ),
    ).toEqual({ wallet: 1500, cardOrCash: 0, givenBack: 1500 });
  });

  it('a declined attempt, a paid retry, then a return: only the retry’s wallet part paid, and it is the refund', () => {
    // Attempt 1 took 500 and was declined (500 back, never paid); attempt 2 took 700 and
    // was captured with 6,934 on the card; the return gave the 700 back.
    const moves: Move[] = [
      ...CARD_PAID,
      { from: 'confirmed', to: 'out_for_delivery' },
      { from: 'out_for_delivery', to: 'delivery_failed' },
      { from: 'delivery_failed', to: 'returned' },
    ];
    expect(
      halalas(
        orderPaidParts(order('mada', 'returned', 7634, 1200, 1200, 700), moves),
      ),
    ).toEqual({ wallet: 700, cardOrCash: 6934, givenBack: 700 });
  });

  it('a declined card or an expired order: nothing paid, nothing refunded', () => {
    const moves: Move[] = [
      { from: null, to: 'pending_payment' },
      { from: 'pending_payment', to: 'cancelled' },
    ];
    expect(
      halalas(
        orderPaidParts(order('card', 'cancelled', 5000, 800, 800), moves),
      ),
    ).toEqual({ wallet: 0, cardOrCash: 0, givenBack: 0 });
  });

  it('an order still waiting for its card: the wallet part it holds, no card yet', () => {
    expect(
      halalas(
        orderPaidParts(order('card', 'pending_payment', 5000, 800, 0), [
          { from: null, to: 'pending_payment' },
        ]),
      ),
    ).toEqual({ wallet: 800, cardOrCash: 0, givenBack: 0 });
  });

  it('a delivered COD + wallet order: the cash is the total less the wallet part', () => {
    const moves: Move[] = [
      { from: null, to: 'new' },
      { from: 'new', to: 'confirmed' },
      { from: 'confirmed', to: 'delivered' },
    ];
    expect(
      halalas(orderPaidParts(order('cod', 'delivered', 7634, 1500, 0), moves)),
    ).toEqual({ wallet: 1500, cardOrCash: 6134, givenBack: 0 });
  });

  it('a pickup COD order not collected yet: no cash yet', () => {
    expect(
      halalas(
        orderPaidParts(order('cod', 'ready', 4000, 0, 0), [
          { from: null, to: 'new' },
          { from: 'new', to: 'ready' },
        ]),
      ),
    ).toEqual({ wallet: 0, cardOrCash: 0, givenBack: 0 });
  });
});

describe('orderPaidParts, an occasion order (contract §6.2)', () => {
  const occasion = (status: Parts['status'], codPart: number) => ({
    ...order('card', status, 290_500, 0, 0),
    orderType: 'occasion' as const,
    codPart: Money.of(codPart),
  });

  it('is the captured payments, not the rest of the total: only the deposit after the deposit (Ex A)', () => {
    expect(
      halalas(
        orderPaidParts(
          { ...occasion('confirmed', 0), total: Money.of(302_500) },
          CARD_PAID,
          Money.of(90_750),
        ),
      ),
    ).toEqual({ wallet: 0, cardOrCash: 90_750, givenBack: 0 });
  });

  it('adds the cash part once delivered, not before (Ex C)', () => {
    expect(
      halalas(
        orderPaidParts(
          occasion('out_for_delivery', 217_875),
          CARD_PAID,
          Money.of(72_625),
        ),
      ),
    ).toEqual({ wallet: 0, cardOrCash: 72_625, givenBack: 0 });
    expect(
      halalas(
        orderPaidParts(
          occasion('delivered', 217_875),
          CARD_PAID,
          Money.of(72_625),
        ),
      ),
    ).toEqual({ wallet: 0, cardOrCash: 290_500, givenBack: 0 });
  });

  it('ignores the captured sum for an ordinary order', () => {
    expect(
      halalas(
        orderPaidParts(
          order('card', 'confirmed', 7_634, 0, 0),
          CARD_PAID,
          Money.of(1),
        ),
      ),
    ).toEqual({ wallet: 0, cardOrCash: 7_634, givenBack: 0 });
  });
});
