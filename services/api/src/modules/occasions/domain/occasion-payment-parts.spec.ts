import { Money } from '@common/money/money';
import { DEFAULT_OCCASION_SETTINGS } from './default-occasion-settings.constants';
import { InMemoryOccasionRequests } from './fakes/in-memory-occasion-requests.fake';
import type { OccasionOrderPayment } from './occasion-order-payment.type';
import type { OccasionOrderState } from './occasion-order-state.type';
import { occasionPaymentParts } from './occasion-payment-parts';
import type { OccasionRequest } from './occasion-request.type';
import { openOccasionRequest } from './open-occasion-request';

const WINDOW = 10 * 60_000;
const NOW = new Date('2027-01-04T09:00:00Z');
const DEPOSIT_AT = new Date('2027-01-04T09:06:10Z');

/** Ex A as `POST` stores it (2 × 150,000 + 2,500 delivery, auto quoted), then `changes`. */
async function seed(
  changes: Partial<OccasionRequest> = {},
): Promise<OccasionRequest> {
  const requests = new InMemoryOccasionRequests();
  const created = await requests.create(
    openOccasionRequest(
      {
        userId: 'user-1',
        typeId: requests.types[0]?.id ?? '',
        hostName: 'أبو خالد',
        guestCount: 60,
        eventDate: '2027-01-14',
        window: { start: '12:00', end: '14:00' },
        fulfilment: 'delivery',
        address: {
          label: 'البيت',
          city: 'الرياض',
          district: null,
          text: 'الرياض',
          latitude: 24.8,
          longitude: 46.6,
        },
        savedAddressId: 'address-1',
        locationNote: null,
        notes: null,
        lines: [
          {
            productId: 'p',
            sizeId: 's',
            quantity: 2,
            cuttingStyleId: null,
            packaging: null,
            exclusionItemIds: [],
            cookDishId: null,
            estimateUnit: Money.of(150_000),
            unit: Money.of(150_000),
            cookExtraPerUnit: Money.zero(),
            names: {
              name: { ar: 'خروف نعيمي', en: 'Naemi lamb' },
              imageUrl: null,
              size: { id: 's', approxWeightGrams: 18_000, tag: null },
              cutting: null,
              exclusions: [],
              cookDish: null,
            },
          },
        ],
        delivery: Money.of(2_500),
      },
      DEFAULT_OCCASION_SETTINGS,
      NOW,
    ),
  );
  return { ...created, ...changes };
}

const pay = (
  over: Partial<OccasionOrderPayment> & Pick<OccasionOrderPayment, 'part'>,
): OccasionOrderPayment => ({
  id: `pay-${over.part}`,
  status: 'captured',
  method: 'mada',
  amount: Money.of(over.part === 'deposit' ? 90_750 : 211_750),
  createdAt: NOW,
  late: false,
  ...over,
});
const order = (over: Partial<OccasionOrderState> = {}): OccasionOrderState => ({
  id: 'order-1',
  number: 'JZ-270104-0007',
  status: 'confirmed',
  payments: [],
  refunds: [],
  ...over,
});
const rows = (parts: ReturnType<typeof occasionPaymentParts>) =>
  parts.map((p) => [p.part, p.status, p.amount.halalas, p.refunded.halalas]);

describe('occasionPaymentParts', () => {
  it('has no parts until quoted, then locks both until accepted', async () => {
    const quoted = await seed();
    expect(
      occasionPaymentParts({ ...quoted, quoted: null }, null, NOW, WINDOW),
    ).toEqual([]);
    expect(rows(occasionPaymentParts(quoted, null, NOW, WINDOW))).toEqual([
      ['deposit', 'locked', 90_750, 0],
      ['balance', 'locked', 211_750, 0],
    ]);
  });

  it('makes the deposit due once accepted, until the quote runs out, and pending while an attempt runs', async () => {
    const accepted = await seed({ status: 'accepted' });
    expect(occasionPaymentParts(accepted, null, NOW, WINDOW)[0]?.status).toBe(
      'due',
    );
    expect(
      occasionPaymentParts(
        accepted,
        null,
        new Date('2027-01-06T09:00:00Z'),
        WINDOW,
      )[0]?.status,
    ).toBe('locked');
    const waiting = order({
      status: 'pending_payment',
      payments: [pay({ part: 'deposit', status: 'initiated' })],
    });
    const withOrder = { ...accepted, orderId: 'order-1' };
    expect(
      occasionPaymentParts(withOrder, waiting, NOW, WINDOW)[0]?.status,
    ).toBe('pending');
    // 10 minutes later the attempt no longer counts: the deposit is due again.
    expect(
      occasionPaymentParts(
        withOrder,
        waiting,
        new Date(NOW.getTime() + 10 * 60_000),
        WINDOW,
      )[0]?.status,
    ).toBe('due');
  });

  it('shows the deposit paid and the balance due from the capture (Ex A)', async () => {
    const paid = await seed({
      status: 'deposit_paid',
      orderId: 'order-1',
      depositPaidAt: DEPOSIT_AT,
      events: [
        {
          id: 'e',
          kind: 'deposit_paid',
          actorType: 'system',
          actorId: null,
          note: null,
          createdAt: DEPOSIT_AT,
        },
      ],
    });
    const parts = occasionPaymentParts(
      paid,
      order({ payments: [pay({ part: 'deposit' })] }),
      NOW,
      WINDOW,
    );
    expect(parts[0]).toMatchObject({
      status: 'paid',
      method: 'mada',
      paidAt: DEPOSIT_AT,
      opensAt: null,
    });
    expect(parts[1]).toMatchObject({
      status: 'due',
      method: null,
      opensAt: DEPOSIT_AT,
    });
    expect(
      occasionPaymentParts(
        { ...paid, status: 'scheduled', balanceMethod: 'cod' },
        order({ payments: [pay({ part: 'deposit' })] }),
        NOW,
        WINDOW,
      )[1],
    ).toMatchObject({ status: 'cod', method: 'cod' });
  });

  it('marks parts refunded whole, newest first for a wallet refund, partial on the balance (Ex A, Ex B)', async () => {
    const both = await seed({ status: 'scheduled', orderId: 'order-1' });
    const payments = [
      pay({ part: 'balance', method: 'card' }),
      pay({ part: 'deposit' }),
    ];
    const refund = (amount: number, paymentId: string | null) => ({
      id: `r-${amount}`,
      amount: Money.of(amount),
      destination:
        paymentId === null ? ('wallet' as const) : ('original' as const),
      status: 'pending' as const,
      paymentId,
      createdAt: NOW,
    });
    expect(
      rows(
        occasionPaymentParts(
          both,
          order({ payments, refunds: [refund(302_500, null)] }),
          NOW,
          WINDOW,
        ),
      ),
    ).toEqual([
      ['deposit', 'refunded', 90_750, 90_750],
      ['balance', 'refunded', 211_750, 211_750],
    ]);
    expect(
      rows(
        occasionPaymentParts(
          both,
          order({ payments, refunds: [refund(100_000, 'pay-balance')] }),
          NOW,
          WINDOW,
        ),
      ),
    ).toEqual([
      ['deposit', 'paid', 90_750, 0],
      ['balance', 'paid', 211_750, 100_000],
    ]);
  });

  it('shows only [full] for the rest when a linked animal prepaid the whole deposit (P5A-5)', async () => {
    const prepaid = Money.of(150_000);
    const quoted = await seed();
    expect(
      rows(occasionPaymentParts(quoted, null, NOW, WINDOW, prepaid)),
    ).toEqual([['full', 'locked', 152_500, 0]]);
    const accepted = await seed({ status: 'accepted' });
    expect(
      rows(occasionPaymentParts(accepted, null, NOW, WINDOW, prepaid)),
    ).toEqual([['full', 'due', 152_500, 0]]);
    const paid = await seed({ status: 'scheduled', orderId: 'order-1' });
    expect(
      rows(
        occasionPaymentParts(
          paid,
          order({
            payments: [pay({ part: 'full', amount: Money.of(152_500) })],
          }),
          NOW,
          WINDOW,
          prepaid,
        ),
      ),
    ).toEqual([['full', 'paid', 152_500, 0]]);
    // Under the deposit: the deposit step stays, less what was prepaid.
    expect(
      rows(occasionPaymentParts(accepted, null, NOW, WINDOW, Money.of(50_000))),
    ).toEqual([
      ['deposit', 'due', 40_750, 0],
      ['balance', 'locked', 211_750, 0],
    ]);
  });

  it('shows one full part once paid in full', async () => {
    const full = await seed({ status: 'scheduled', orderId: 'order-1' });
    expect(
      rows(
        occasionPaymentParts(
          full,
          order({
            payments: [pay({ part: 'full', amount: Money.of(302_500) })],
          }),
          NOW,
          WINDOW,
        ),
      ),
    ).toEqual([['full', 'paid', 302_500, 0]]);
  });

  it('counts a full payment captured late as none: no [full], nothing paid (§6.1)', async () => {
    const paid = await seed({ status: 'deposit_paid', orderId: 'order-1' });
    expect(
      rows(
        occasionPaymentParts(
          paid,
          order({
            payments: [
              pay({
                id: 'late',
                part: 'full',
                amount: Money.of(302_500),
                status: 'refunded',
                late: true,
              }),
              pay({ part: 'deposit' }),
            ],
            refunds: [
              {
                id: 'r-late',
                amount: Money.of(302_500),
                destination: 'original',
                status: 'succeeded',
                paymentId: 'late',
                createdAt: NOW,
              },
            ],
          }),
          NOW,
          WINDOW,
        ),
      ),
    ).toEqual([
      ['deposit', 'paid', 90_750, 0],
      ['balance', 'due', 211_750, 0],
    ]);
  });

  it('counts a balance in cash as paid once the order is delivered or collected, not before (QA P-4)', async () => {
    const FULFILLED_AT = new Date('2027-01-14T13:00:00Z');
    const cod = await seed({
      status: 'fulfilled',
      orderId: 'order-1',
      balanceMethod: 'cod',
      events: [
        {
          id: 'f',
          kind: 'fulfilled',
          actorType: 'system',
          actorId: null,
          note: null,
          createdAt: FULFILLED_AT,
        },
      ],
    });
    const payments = [pay({ part: 'deposit' })];
    for (const status of ['delivered', 'collected'])
      expect(
        occasionPaymentParts(cod, order({ status, payments }), NOW, WINDOW)[1],
      ).toMatchObject({
        status: 'paid',
        method: 'cod',
        amount: Money.of(211_750),
        refunded: Money.zero(),
        paidAt: FULFILLED_AT,
      });
    for (const status of ['out_for_delivery', 'returned'])
      expect(
        occasionPaymentParts(cod, order({ status, payments }), NOW, WINDOW)[1],
      ).toMatchObject({ status: 'cod', method: 'cod', paidAt: null });
  });

  it('has no balance part when the balance is 0 (depositPct 100, QA P-8)', async () => {
    const whole = await seed({ status: 'accepted', depositPct: 100 });
    expect(rows(occasionPaymentParts(whole, null, NOW, WINDOW))).toEqual([
      ['deposit', 'due', 302_500, 0],
    ]);
  });

  it('shows a deposit captured late on a cancelled request as refunded to its card (OCC-F2)', async () => {
    const cancelled = await seed({ status: 'cancelled', orderId: 'order-1' });
    const parts = occasionPaymentParts(
      cancelled,
      order({
        status: 'cancelled',
        payments: [pay({ part: 'deposit', status: 'refunded', late: true })],
      }),
      NOW,
      WINDOW,
    );
    expect(rows(parts)).toEqual([
      ['deposit', 'refunded', 90_750, 90_750],
      ['balance', 'void', 211_750, 0],
    ]);
    expect(parts[0]).toMatchObject({ method: 'mada', paidAt: null });
  });

  it('voids a cash balance once the request is cancelled before collection (OCC-F5)', async () => {
    const cancelled = await seed({
      status: 'cancelled',
      orderId: 'order-1',
      balanceMethod: 'cod',
    });
    expect(
      occasionPaymentParts(
        cancelled,
        order({ status: 'cancelled', payments: [pay({ part: 'deposit' })] }),
        NOW,
        WINDOW,
      )[1],
    ).toMatchObject({ status: 'void', method: 'cod', paidAt: null });
  });

  it('voids an unpaid card balance once the request is cancelled (QA N-3)', async () => {
    const cancelled = await seed({ status: 'cancelled', orderId: 'order-1' });
    expect(
      occasionPaymentParts(
        cancelled,
        order({ status: 'cancelled', payments: [pay({ part: 'deposit' })] }),
        NOW,
        WINDOW,
      )[1],
    ).toMatchObject({ status: 'void', method: null, paidAt: null });
  });
});
