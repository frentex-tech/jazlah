import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import type { Order } from '../domain/order.type';
import { FindOrderUseCase } from './find-order.use-case';

describe('FindOrderUseCase', () => {
  it('answers any order, whoever placed it', async () => {
    const orders = new InMemoryOrderRepository();
    orders.saved.push({ id: 'order-1', userId: 'user-9' } as Order);

    await expect(
      new FindOrderUseCase(orders).execute('order-1'),
    ).resolves.toMatchObject({ id: 'order-1' });
  });

  it('is NOT_FOUND for an unknown order', async () => {
    await expect(
      new FindOrderUseCase(new InMemoryOrderRepository()).execute('order-1'),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
  });
});
