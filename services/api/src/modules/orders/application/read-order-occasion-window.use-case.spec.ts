import { ReadOrderOccasionWindowUseCase } from './read-order-occasion-window.use-case';

function setup() {
  const asked: string[] = [];
  const useCase = new ReadOrderOccasionWindowUseCase({
    windowOf: (requestId: string) => {
      asked.push(requestId);
      return Promise.resolve(
        requestId === 'request-1' ? { start: '12:00', end: '14:00' } : null,
      );
    },
  });
  return { asked, useCase };
}

it('answers the request’s window for an occasion order that stores none', async () => {
  const { asked, useCase } = setup();
  expect(
    await useCase.execute({ occasionRequestId: 'request-1', window: null }),
  ).toEqual({ start: '12:00', end: '14:00' });
  expect(asked).toEqual(['request-1']);
});

it('asks nothing for an ordinary order or an occasion order with its own window', async () => {
  const { asked, useCase } = setup();
  expect(
    await useCase.execute({ occasionRequestId: null, window: null }),
  ).toBeNull();
  expect(
    await useCase.execute({
      occasionRequestId: 'request-1',
      window: { start: '16:00', end: '22:00' },
    }),
  ).toBeNull();
  expect(asked).toEqual([]);
});

it('answers null when the request is gone', async () => {
  const { useCase } = setup();
  expect(
    await useCase.execute({ occasionRequestId: 'request-2', window: null }),
  ).toBeNull();
});
