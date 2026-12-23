import type { OrderAdhaTerms } from '../domain/order-adha-terms.type';
import type { OrderAdhaSlots } from '../domain/ports/order-adha-slots.port';
import { ReadOrderAdhaTermsUseCase } from './read-order-adha-terms.use-case';

describe('ReadOrderAdhaTermsUseCase', () => {
  const terms: OrderAdhaTerms = {
    slotId: 'slot-1',
    slotStart: '07:00',
    slotEnd: '11:00',
    cancelUntil: new Date('2027-05-14T04:00:00.000Z'),
  };
  const asked: string[] = [];
  const slots: OrderAdhaSlots = {
    termsOf: (slotId) => {
      asked.push(slotId);
      return Promise.resolve(slotId === 'slot-1' ? terms : null);
    },
  };

  it('answers the slot terms of an Adha order', async () => {
    const useCase = new ReadOrderAdhaTermsUseCase(slots);

    expect(await useCase.execute({ adhaSlotId: 'slot-1' })).toEqual(terms);
    expect(await useCase.execute({ adhaSlotId: 'gone' })).toBeNull();
  });

  it('answers null for any other order without asking', async () => {
    asked.length = 0;
    const useCase = new ReadOrderAdhaTermsUseCase(slots);

    expect(await useCase.execute({ adhaSlotId: null })).toBeNull();
    expect(asked).toEqual([]);
  });
});
