import { Money } from '@common/money/money';
import { ListMyReservedAnimalsUseCase } from './list-my-reserved-animals.use-case';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

describe('ListMyReservedAnimalsUseCase', () => {
  it('lists only the customer’s animals, with allowedActions and the deposit methods while reserved', async () => {
    const kit = reservedAnimalsKit();
    kit.payments.walletBalance = Money.of(12_000);
    const reserved = await seedAnimal(kit.animals);
    const paid = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'deposit_paid',
      registeredAt: new Date('2026-12-28T10:00:00.000Z'),
    }));
    await seedAnimal(kit.animals, (a) => ({ ...a, userId: KIT.otherCustomer }));
    const useCase = new ListMyReservedAnimalsUseCase(kit.animals, kit.views);

    const page = await useCase.execute({
      userId: KIT.customer,
      status: null,
      page: { cursor: null, limit: 20 },
    });

    expect(page.items.map((v) => [v.animal.id, v.allowedActions])).toEqual([
      [paid.id, ['schedule', 'cancel']],
      [reserved.id, ['pay_deposit', 'cancel']],
    ]);
    expect(page.items[0]?.paymentMethods).toBeNull();
    expect(page.items[1]?.paymentMethods?.items).toContainEqual({
      method: 'wallet',
      isAvailable: false,
      reason: 'INSUFFICIENT_BALANCE',
    });
    expect(page.items[1]?.customer).toBeNull();

    const onlyPaid = await useCase.execute({
      userId: KIT.customer,
      status: 'deposit_paid',
      page: { cursor: null, limit: 20 },
    });
    expect(onlyPaid.items.map((v) => v.animal.id)).toEqual([paid.id]);
  });
});
