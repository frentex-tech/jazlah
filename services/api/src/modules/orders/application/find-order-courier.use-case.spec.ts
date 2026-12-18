import { FindOrderCourierUseCase } from './find-order-courier.use-case';

describe('FindOrderCourierUseCase', () => {
  it('answers the courier the delivery module recorded', async () => {
    const courier = { name: 'أبو فهد', phone: '+966500000001' };
    const asked: string[] = [];
    const useCase = new FindOrderCourierUseCase({
      courierOf: (orderId) => {
        asked.push(orderId);
        return Promise.resolve(courier);
      },
    });

    expect(await useCase.execute('order-1')).toEqual(courier);
    expect(asked).toEqual(['order-1']);
  });

  it('answers null when no delivery module is bound', async () => {
    expect(await new FindOrderCourierUseCase().execute('order-1')).toBeNull();
  });
});
