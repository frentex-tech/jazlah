import { Money } from '@common/money/money';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { Order } from '../domain/order.type';
import { ReadOrderTimelineUseCase } from './read-order-timeline.use-case';

const at = (minute: number) => new Date(Date.UTC(2026, 11, 21, 9, minute));

async function anOrder(): Promise<Order> {
  const placed = await placeTestOrder(new InMemoryOrderRepository(), {
    number: 'JZ-261221-0001',
    status: 'confirmed',
    paymentMethod: 'mada',
    at: at(0),
  });
  return {
    ...placed,
    customer: { name: 'نورة', phone: '+966500000001' },
    history: [
      {
        from: null,
        to: 'pending_payment',
        actorType: 'customer',
        actorId: 'customer-1',
        note: null,
        at: at(0),
      },
      {
        from: 'pending_payment',
        to: 'confirmed',
        actorType: 'system',
        actorId: null,
        note: null,
        at: at(2),
      },
      {
        from: 'confirmed',
        to: 'cancelled',
        actorType: 'admin',
        actorId: 'admin-1',
        note: 'نفد',
        at: at(6),
      },
    ],
  };
}

describe('ReadOrderTimelineUseCase', () => {
  it('merges status moves, payments, refunds, deliveries and complaints oldest first, naming who did it', async () => {
    const useCase = new ReadOrderTimelineUseCase(
      {
        orderEvents: () =>
          Promise.resolve([
            {
              kind: 'failed',
              at: at(1),
              amount: Money.of(6_400),
              method: 'card',
            },
            {
              kind: 'captured',
              at: at(2),
              amount: Money.of(6_400),
              method: 'mada',
            },
          ]),
      },
      {
        deliveryEventsOf: () =>
          Promise.resolve([
            {
              at: at(4),
              kind: 'courier_assigned',
              detail: 'سالم',
              state: null,
              amount: null,
              actorId: 'admin-2',
            },
          ]),
      },
      {
        canComplainAbout: () => Promise.resolve(false),
        complaintEventsOf: () =>
          Promise.resolve([
            {
              at: at(5),
              kind: 'complaint_opened',
              detail: 'C-7',
              state: null,
              amount: null,
              actorId: 'customer-1',
            },
          ]),
      },
      {
        namesOf: (ids) =>
          Promise.resolve(
            new Map(
              ids
                .filter((id) => id.startsWith('admin'))
                .map((id) => [id, `staff ${id}`]),
            ),
          ),
      },
      {
        walletEventsOf: () =>
          Promise.resolve([
            {
              at: new Date(at(0).getTime() + 1),
              kind: 'wallet_paid',
              detail: null,
              state: null,
              amount: Money.of(1_000),
              actorId: null,
            },
          ]),
      },
    );

    const timeline = await useCase.execute(await anOrder(), [
      {
        id: 'r1',
        amount: Money.of(3_000),
        destination: 'wallet',
        status: 'succeeded',
        reason: 'نفد',
        createdAt: at(7),
        actorId: 'admin-1',
        overdue: false,
      },
    ]);

    expect(
      timeline.map(({ kind, detail, state, amount, actorName }) => [
        kind,
        detail,
        state,
        amount?.halalas ?? null,
        actorName,
      ]),
    ).toEqual([
      ['status_changed', 'pending_payment', null, null, 'نورة'],
      ['wallet_paid', null, null, 1_000, null],
      ['payment_failed', 'card', null, 6_400, null],
      ['status_changed', 'confirmed', null, null, null],
      ['payment_captured', 'mada', null, 6_400, null],
      ['courier_assigned', 'سالم', null, null, 'staff admin-2'],
      ['complaint_opened', 'C-7', null, null, 'نورة'],
      ['status_changed', 'cancelled', null, null, 'staff admin-1'],
      ['refund_created', 'wallet', 'succeeded', 3_000, 'staff admin-1'],
    ]);
  });

  it('shows a late capture and its automatic card refund after it (QA7 J-4)', async () => {
    const order = await anOrder();
    const useCase = new ReadOrderTimelineUseCase({
      orderEvents: () =>
        Promise.resolve([
          {
            kind: 'captured',
            at: at(8),
            amount: Money.of(6_700),
            method: 'card',
          },
          {
            kind: 'refunded',
            at: at(9),
            amount: Money.of(6_700),
            method: 'card',
          },
        ]),
    });

    const timeline = await useCase.execute(
      { ...order, history: order.history.slice(2) },
      [],
    );

    expect(
      timeline.map(({ kind, detail, state, amount, actorName }) => [
        kind,
        detail,
        state,
        amount?.halalas ?? null,
        actorName,
      ]),
    ).toEqual([
      ['status_changed', 'cancelled', null, null, null],
      ['payment_captured', 'card', null, 6_700, null],
      ['refund_created', 'original', 'succeeded', 6_700, null],
    ]);
  });

  it('names a succeeded card order refund from its order_refunds row once the payments omit its ledger entry (QA10 M-1; the repository spec and e2e prove the filter)', async () => {
    const order = await anOrder();
    // The repository reads no ledger entry keyed by an order refund: capture only.
    const useCase = new ReadOrderTimelineUseCase(
      {
        orderEvents: () =>
          Promise.resolve([
            {
              kind: 'captured',
              at: at(2),
              amount: Money.of(6_400),
              method: 'card',
            },
          ]),
      },
      undefined,
      undefined,
      {
        namesOf: (ids) =>
          Promise.resolve(new Map(ids.map((id) => [id, `staff ${id}`]))),
      },
    );

    const timeline = await useCase.execute(
      { ...order, history: order.history.slice(1, 2) },
      [
        {
          id: 'r1',
          amount: Money.of(2_000),
          destination: 'original',
          status: 'succeeded',
          reason: 'missing_item',
          createdAt: at(7),
          actorId: 'admin-1',
          overdue: false,
        },
      ],
    );

    expect(
      timeline.map(({ kind, detail, state, amount, actorName }) => [
        kind,
        detail,
        state,
        amount?.halalas ?? null,
        actorName,
      ]),
    ).toEqual([
      ['status_changed', 'confirmed', null, null, null],
      ['payment_captured', 'card', null, 6_400, null],
      ['refund_created', 'original', 'succeeded', 2_000, 'staff admin-1'],
    ]);
  });

  it('keeps the name a module gives its own line: a kitchen step has the kitchen as actor (QA K-5)', async () => {
    const order = await anOrder();
    const useCase = new ReadOrderTimelineUseCase(
      { orderEvents: () => Promise.resolve([]) },
      undefined,
      undefined,
      {
        namesOf: (ids) =>
          Promise.resolve(new Map(ids.map((id) => [id, `staff ${id}`]))),
      },
      undefined,
      {
        cookingEventsOf: () =>
          Promise.resolve([
            {
              at: at(4),
              kind: 'cooking_ready',
              detail: 'مطبخ الريم',
              detailEn: 'Al Reem Kitchen',
              state: null,
              amount: null,
              actorId: null,
              actorName: 'مطبخ الريم',
            },
            {
              at: at(3),
              kind: 'cooking_assigned',
              detail: 'مطبخ الريم',
              state: null,
              amount: null,
              actorId: 'admin-2',
            },
          ]),
      },
    );

    const timeline = await useCase.execute(
      { ...order, history: order.history.slice(1, 2) },
      [],
    );

    expect(
      timeline.map(({ kind, detailEn, actorName }) => [
        kind,
        detailEn,
        actorName,
      ]),
    ).toEqual([
      ['status_changed', undefined, null],
      ['cooking_assigned', undefined, 'staff admin-2'],
      ['cooking_ready', 'Al Reem Kitchen', 'مطبخ الريم'],
    ]);
  });

  it('adds nothing for a module not bound, and looks up no names without actors', async () => {
    const order = await anOrder();
    const useCase = new ReadOrderTimelineUseCase({
      orderEvents: () => Promise.resolve([]),
    });

    const timeline = await useCase.execute(
      { ...order, history: order.history.slice(1, 2) },
      [],
    );

    expect(timeline.map(({ kind }) => kind)).toEqual(['status_changed']);
  });

  it('shows each captured occasion payment as its own line with its part, and a card refund with its payment’s part (contract §6.5)', async () => {
    const order = await anOrder();
    const useCase = new ReadOrderTimelineUseCase({
      orderEvents: () =>
        Promise.resolve([
          {
            kind: 'captured',
            at: at(3),
            amount: Money.of(90_750),
            method: 'mada',
            paymentId: 'deposit',
            occasionPart: 'deposit',
          },
          {
            kind: 'captured',
            at: at(4),
            amount: Money.of(211_750),
            method: 'mada',
            paymentId: 'balance',
            occasionPart: 'balance',
          },
        ]),
    });

    const timeline = await useCase.execute(
      { ...order, history: order.history.slice(0, 1) },
      [
        {
          id: 'r1',
          amount: Money.of(211_750),
          destination: 'original',
          status: 'pending',
          reason: 'x',
          createdAt: at(8),
          actorId: null,
          overdue: false,
          paymentId: 'balance',
        },
        {
          id: 'r2',
          amount: Money.of(1_000),
          destination: 'wallet',
          status: 'succeeded',
          reason: 'x',
          createdAt: at(9),
          actorId: null,
          overdue: false,
          paymentId: null,
        },
      ],
    );

    expect(
      timeline.map(({ kind, amount, occasionPart }) => [
        kind,
        amount?.halalas ?? null,
        occasionPart ?? null,
      ]),
    ).toEqual([
      ['status_changed', null, null],
      ['payment_captured', 90_750, 'deposit'],
      ['payment_captured', 211_750, 'balance'],
      ['refund_created', 211_750, 'balance'],
      ['refund_created', 1_000, null],
    ]);
  });
});
