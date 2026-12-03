import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { LockOrderUseCase } from './lock-order.use-case';

describe('LockOrderUseCase', () => {
  it('returns the order under its root lock, scoped when a vendor acts', async () => {
    const orders = new InMemoryOrderRepository();
    const order = await placeTestOrder(orders, {
      number: 'JZ-261128-0001',
      at: new Date('2026-11-28T12:00:00.000Z'),
    });
    const useCase = new LockOrderUseCase(orders);
    await expect(useCase.execute(order.id)).resolves.toEqual(order);
    await expect(useCase.execute(order.id, order.vendorId)).resolves.toEqual(
      order,
    );
    await expect(
      useCase.execute(order.id, 'another-vendor'),
    ).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });

  it('answers missing and another vendor order identically', async () => {
    const useCase = new LockOrderUseCase(new InMemoryOrderRepository());
    await expect(useCase.execute('unknown')).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
