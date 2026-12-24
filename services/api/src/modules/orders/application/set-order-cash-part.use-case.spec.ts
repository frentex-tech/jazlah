import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { OrderPaymentMethod } from '../domain/order-payment-method.type';
import type { OrderStatus } from '../domain/order-status.type';
import { LockOrderUseCase } from './lock-order.use-case';
import { SetOrderCashPartUseCase } from './set-order-cash-part.use-case';

async function setUp(status: OrderStatus, paymentMethod: OrderPaymentMethod) {
  const orders = new InMemoryOrderRepository();
  const order = await placeTestOrder(orders, {
    number: 'JZ-261223-0001',
    status,
    paymentMethod,
    at: new Date('2026-12-23T09:00:00Z'),
  });
  const useCase = new SetOrderCashPartUseCase(
    { run: (work) => work() },
    new LockOrderUseCase(orders),
    orders,
  );
  return { orders, order, useCase };
}

describe('SetOrderCashPartUseCase', () => {
  it('sets the cash part of a card-paid order (Ex C: the balance 217,875)', async () => {
    const { orders, order, useCase } = await setUp('confirmed', 'card');

    const updated = await useCase.execute(order.id, Money.of(217_875));

    expect(updated.codPart.halalas).toBe(217_875);
    expect(orders.saved[0].codPart.halalas).toBe(217_875);
    expect((await useCase.execute(order.id, Money.zero())).codPart).toEqual(
      Money.zero(),
    );
  });

  it.each<[OrderStatus, OrderPaymentMethod]>([
    ['cancelled', 'card'],
    ['new', 'cod'],
  ])(
    'refuses a %s %s order with ORDER_TRANSITION_NOT_ALLOWED',
    async (status, method) => {
      const { orders, order, useCase } = await setUp(status, method);

      await expect(
        useCase.execute(order.id, Money.of(100)),
      ).rejects.toMatchObject(
        new AppError(ErrorCode.ORDER_TRANSITION_NOT_ALLOWED, {
          details: { from: status },
        }),
      );
      expect(orders.saved[0].codPart).toEqual(Money.zero());
    },
  );

  it('refuses a negative amount and an unknown order', async () => {
    const { order, useCase } = await setUp('confirmed', 'card');

    expect(() => useCase.execute(order.id, Money.of(-1))).toThrow(RangeError);
    await expect(useCase.execute('nope', Money.of(1))).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
