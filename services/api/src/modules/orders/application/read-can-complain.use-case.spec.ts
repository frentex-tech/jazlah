import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { ReadCanComplainUseCase } from './read-can-complain.use-case';

const anOrder = () =>
  placeTestOrder(new InMemoryOrderRepository(), {
    number: 'JZ-261222-0001',
    status: 'delivered',
    at: new Date('2026-12-22T09:00:00Z'),
  });

describe('ReadCanComplainUseCase', () => {
  it('answers what the complaints module says about the order', async () => {
    const order = await anOrder();
    const asked: string[] = [];
    const useCase = new ReadCanComplainUseCase({
      complaintEventsOf: () => Promise.resolve([]),
      canComplainAbout: (about) => {
        asked.push(about.id);
        return Promise.resolve(true);
      },
    });

    expect(await useCase.execute(order)).toBe(true);
    expect(asked).toEqual([order.id]);
  });

  it('is false without the complaints module', async () => {
    const order = await anOrder();

    expect(await new ReadCanComplainUseCase().execute(order)).toBe(false);
  });
});
