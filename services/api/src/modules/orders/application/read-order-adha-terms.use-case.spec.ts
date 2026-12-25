import type { OrderAdhaTerms } from '../domain/order-adha-terms.type';
import type { OrderAdhaSlots } from '../domain/ports/order-adha-slots.port';
import { ReadOrderAdhaTermsUseCase } from './read-order-adha-terms.use-case';

describe('ReadOrderAdhaTermsUseCase', () => {
  const terms: OrderAdhaTerms = {
    slotId: 'slot-1',
    slotStart: '07:00',
    slotEnd: '11:00',
    cancelHoursBefore: 48,
    cancelUntil: new Date('2027-05-14T04:00:00.000Z'),
  };
  const asked: string[] = [];
  const hoursAsked: (number | null)[] = [];
  const slots: OrderAdhaSlots = {
    termsOf: (slotId, hours) => {
      asked.push(slotId);
      hoursAsked.push(hours);
      return Promise.resolve(slotId === 'slot-1' ? terms : null);
    },
  };

  it('answers the slot terms of an Adha order', async () => {
    const useCase = new ReadOrderAdhaTermsUseCase(slots);

    expect(await useCase.execute({ adhaSlotId: 'slot-1' })).toEqual(terms);
    expect(await useCase.execute({ adhaSlotId: 'gone' })).toBeNull();
  });

  it('asks with the hours fixed on the order, and the season’s (null) for none saved (QA ADH-F4)', async () => {
    hoursAsked.length = 0;
    const useCase = new ReadOrderAdhaTermsUseCase(slots);

    await useCase.execute({ adhaSlotId: 'slot-1', adhaCancelHoursBefore: 24 });
    await useCase.execute({
      adhaSlotId: 'slot-1',
      adhaCancelHoursBefore: null,
    });
    expect(hoursAsked).toEqual([24, null]);
  });

  it('answers null for any other order without asking', async () => {
    asked.length = 0;
    const useCase = new ReadOrderAdhaTermsUseCase(slots);

    expect(await useCase.execute({ adhaSlotId: null })).toBeNull();
    expect(asked).toEqual([]);
  });
});
