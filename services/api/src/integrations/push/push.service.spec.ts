import { PushError } from './push.errors';
import { PushService } from './push.service';
import { FakePushProvider } from './testing';
const message = {
  notificationId: 'notification',
  destinations: ['test-registration-one', 'test-registration-two'],
  title: 'Ready',
  body: 'Ready',
  data: {
    route: 'order' as const,
    id: 'order',
  },
};
it('keeps partial results per destination without turning success into a retry', async () => {
  const fake = new FakePushProvider();
  fake.failures.set('test-registration-two', {
    destination: 'test-registration-two',
    accepted: false,
    reason: 'invalid-destination',
    retryable: false,
  });
  const results = await new PushService(fake).send(
    message,
    new AbortController().signal,
  );
  expect(results[0]?.accepted).toBe(true);
  expect(results[1]).toMatchObject({ accepted: false, retryable: false });
});
it('maps a thrown transport failure without retaining payloads', async () => {
  const service = new PushService({
    name: 'failing',
    send: () => Promise.reject(new Error('unsafe response')),
  });
  await expect(
    service.send(message, new AbortController().signal),
  ).rejects.toMatchObject({ retryable: true, cause: undefined });
});

it('bounds a hung provider and aborts its call', async () => {
  jest.useFakeTimers();
  let observed: AbortSignal | undefined;
  try {
    const service = new PushService({
      name: 'hanging',
      send: (_message, signal) => {
        observed = signal;
        return new Promise(() => undefined);
      },
    });
    const sending = service.send(message, new AbortController().signal);
    const assertion = expect(sending).rejects.toMatchObject({
      retryable: true,
    });
    await jest.advanceTimersByTimeAsync(10_000);
    await assertion;
    expect(observed?.aborted).toBe(true);
  } finally {
    jest.useRealTimers();
  }
});

it('preserves a permanent mapped provider failure', async () => {
  const service = new PushService({
    name: 'permanent',
    send: () => Promise.reject(new PushError(false)),
  });
  await expect(
    service.send(message, new AbortController().signal),
  ).rejects.toMatchObject({ retryable: false });
});
