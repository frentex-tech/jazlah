import { Money } from '@common/money/money';
import { occasionTestKit } from '../application/occasion-test-kit.fake';
import { toOccasionResponse } from './to-occasion-response';

describe('toOccasionResponse', () => {
  it('writes Ex A, auto quoted, as the customer detail', async () => {
    const kit = occasionTestKit();
    const request = await kit.seed();
    const body = toOccasionResponse({
      request,
      pickupPoint: null,
      actorNames: new Map([['user-1', 'أبو خالد']]),
      now: kit.clock.now(),
    });
    expect(body).toMatchObject({
      number: 'OC-1001',
      status: 'quoted',
      summary: { ar: '2 × خروف نعيمي', en: '2 × Naemi lamb' },
      carcasses: 2,
      estimateHalalas: 302_500,
      quotedHalalas: 302_500,
      totalHalalas: 302_500,
      vatHalalas: 39_457,
      depositHalalas: 90_750,
      balanceHalalas: 211_750,
      quote: {
        carcassUnitHalalas: null,
        servicesHalalas: 0,
        deliveryHalalas: 2_500,
        expiresAt: '2027-01-06T09:00:00.000Z',
      },
      paymentMethods: [],
      refunds: [],
      refundOnCancelHalalas: 0,
      allowedActions: ['accept', 'request_change', 'cancel'],
      address: { savedAddressId: 'c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f' },
      city: { ar: 'الرياض', en: 'الرياض' },
      paidHalalas: 0,
      balanceStatus: 'locked',
    });
    expect(body.lines[0]).toMatchObject({
      packaging: 'vacuum',
      unitPriceHalalas: 150_000,
      cookExtraHalalas: 0,
      totalHalalas: 300_000,
      cookDish: null,
    });
    expect(body.breakdown.map((row) => [row.kind, row.amountHalalas])).toEqual([
      ['line', 300_000],
      ['delivery', 2_500],
      ['vat', 39_457],
    ]);
    expect(body.payments.map((p) => p.status)).toEqual(['locked', 'locked']);
    expect(body.timeline.map((t) => [t.kind, t.actor])).toEqual([
      ['created', { type: 'customer', name: 'أبو خالد' }],
      ['quoted', { type: 'system', name: null }],
    ]);
  });

  it('offers mada and card and a due deposit once accepted, and nothing to refund when cancel is not allowed', async () => {
    const kit = occasionTestKit();
    const accepted = await kit.seed({ status: 'accepted' });
    const now = kit.clock.now();
    const view = { pickupPoint: null, actorNames: new Map(), now };
    const body = toOccasionResponse({ ...view, request: accepted });
    expect(body.paymentMethods).toEqual(['mada', 'card']);
    expect(body.payments[0]?.status).toBe('due');
    const cancelled = await kit.seed({ status: 'cancelled' });
    expect(
      toOccasionResponse({ ...view, request: cancelled }).refundOnCancelHalalas,
    ).toBeNull();
  });

  it('shows a cook dish with its extra per animal, and no city or balance before a quote for pickup', async () => {
    const kit = occasionTestKit();
    const seeded = await kit.seed();
    const [line] = seeded.lines;
    if (line === undefined) throw new Error('Ex A has a line');
    const request = {
      ...seeded,
      address: null,
      quoted: null,
      depositPct: null,
      lines: [
        {
          ...line,
          cookExtraPerUnit: Money.of(25_000),
          names: {
            ...line.names,
            cookDish: { id: 'dish-1', name: { ar: 'مندي', en: 'Mandi' } },
          },
        },
      ],
    };
    const body = toOccasionResponse({
      request,
      pickupPoint: null,
      actorNames: new Map(),
      now: kit.clock.now(),
    });
    expect(body.lines[0]).toMatchObject({
      cookDish: {
        id: 'dish-1',
        name: { ar: 'مندي', en: 'Mandi' },
        extraHalalas: 25_000,
      },
      cookExtraHalalas: 50_000,
    });
    expect(body).toMatchObject({
      city: null,
      payments: [],
      paidHalalas: 0,
      balanceStatus: null,
    });
  });
});
