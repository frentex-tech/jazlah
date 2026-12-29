import { linkedAnimal } from '../domain/fakes/linked-animal.fake';
import { Money } from '@common/money/money';
import { occasionTestKit } from '../application/occasion-test-kit.fake';
import { toOccasionResponse } from './to-occasion-response';

describe('toOccasionResponse', () => {
  it('shows the linked animal and what is still due after its prepaid amount (animals.md §4.4)', async () => {
    const kit = occasionTestKit();
    const accepted = await kit.seed({ status: 'accepted' });
    const view = {
      request: accepted,
      pickupPoint: null,
      actorNames: new Map(),
      order: null,
      codBalance: false,
      now: kit.clock.now(),
    };
    const body = toOccasionResponse({
      ...view,
      linkedAnimal: linkedAnimal(50_000, 5_000),
    });
    expect(body).toMatchObject({
      linkedAnimal: {
        id: 'animal-1',
        number: 'AN-000001',
        product: { id: 'product-1', nameAr: 'نعيمي', nameEn: 'Naimi' },
        size: { id: 'size-1', nameAr: 'جذع', nameEn: 'Jadha' },
        agreedPriceHalalas: 150_000,
        depositHalalas: 50_000,
        visitFeeCreditHalalas: 5_000,
        prepaidHalalas: 55_000,
      },
      prepaidHalalas: 55_000,
      depositHalalas: 90_750,
      depositDueHalalas: 35_750,
      balanceDueHalalas: 211_750,
    });
    expect(body.payments.map((p) => p.amountHalalas)).toEqual([
      35_750, 211_750,
    ]);
    const covered = toOccasionResponse({
      ...view,
      linkedAnimal: linkedAnimal(100_000, 0),
    });
    expect(covered).toMatchObject({
      depositDueHalalas: 0,
      balanceDueHalalas: 202_500,
    });
    expect(covered.allowedActions).not.toContain('pay_deposit');
    expect(covered.allowedActions).toContain('pay_full');
    const none = toOccasionResponse({ ...view, linkedAnimal: null });
    expect(none).toMatchObject({
      linkedAnimal: null,
      prepaidHalalas: 0,
      depositDueHalalas: 90_750,
      balanceDueHalalas: 211_750,
    });
  });

  it('writes Ex A, auto quoted, as the customer detail', async () => {
    const kit = occasionTestKit();
    const request = await kit.seed();
    const body = toOccasionResponse({
      request,
      pickupPoint: null,
      linkedAnimal: null,
      actorNames: new Map([['user-1', 'أبو خالد']]),
      order: null,
      codBalance: false,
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
    const view = {
      pickupPoint: null,
      linkedAnimal: null,
      actorNames: new Map(),
      order: null,
      codBalance: false,
      now,
    };
    const body = toOccasionResponse({ ...view, request: accepted });
    expect(body.paymentMethods).toEqual(['mada', 'card']);
    expect(body.payments[0]?.status).toBe('due');
    const cancelled = await kit.seed({ status: 'cancelled' });
    expect(
      toOccasionResponse({ ...view, request: cancelled }).refundOnCancelHalalas,
    ).toBeNull();
  });

  it('writes Ex A after its deposit from the order: paid, balance due, cancel refunds what was paid', async () => {
    const kit = occasionTestKit();
    const depositAt = new Date('2027-01-04T09:05:00.000Z');
    const request = await kit.seed({
      status: 'deposit_paid',
      orderId: 'order-1',
      depositPaidAt: depositAt,
      balanceDueAt: new Date('2027-01-12T21:00:00.000Z'),
      events: [
        ...(await kit.seed()).events,
        {
          id: 'event-9',
          kind: 'deposit_paid',
          actorType: 'system',
          actorId: null,
          note: null,
          createdAt: depositAt,
        },
      ],
    });
    const order = {
      id: 'order-1',
      number: 'JZ-270104-0001',
      status: 'new',
      payments: [
        {
          id: 'payment-1',
          part: 'deposit' as const,
          status: 'captured' as const,
          method: 'mada' as const,
          amount: Money.of(90_750),
          createdAt: kit.clock.now(),
          late: false,
        },
      ],
      refunds: [],
    };
    const body = toOccasionResponse({
      request,
      pickupPoint: null,
      linkedAnimal: null,
      actorNames: new Map(),
      order,
      codBalance: true,
      now: kit.clock.now(),
    });
    expect(body).toMatchObject({
      orderNumber: 'JZ-270104-0001',
      paidHalalas: 90_750,
      balanceStatus: 'due',
      balanceDueAt: '2027-01-12T21:00:00.000Z',
      paymentMethods: ['mada', 'card', 'cod'],
      refundOnCancelHalalas: 90_750,
    });
    expect(body.allowedActions).toEqual([
      'pay_balance',
      'choose_cod_balance',
      'cancel',
    ]);
    expect(body.payments.map((p) => [p.part, p.status])).toEqual([
      ['deposit', 'paid'],
      ['balance', 'due'],
    ]);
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
      linkedAnimal: null,
      actorNames: new Map(),
      order: null,
      codBalance: false,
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
