import { WelcomePushService, WELCOME_MESSAGES } from './welcome-push.service';
import type { PushService } from '@integrations/push';
import type { RedisService } from '@infra/redis/redis.service';

function setup(enabled: boolean) {
  const keys = new Set<string>();
  const redis = {
    set: jest.fn((key: string) => {
      if (keys.has(key)) return Promise.resolve(null);
      keys.add(key);
      return Promise.resolve('OK');
    }),
  } as unknown as RedisService;
  const sent: { destinations: readonly string[]; title: string }[] = [];
  const push = {
    send: jest.fn(
      (message: { destinations: readonly string[]; title: string }) => {
        sent.push(message);
        return Promise.resolve([
          {
            destination: message.destinations[0],
            accepted: true,
            messageId: 'm',
          },
        ]);
      },
    ),
  } as unknown as PushService;
  return { service: new WelcomePushService(push, redis, { enabled }), sent };
}

it('sends the welcome series to the first registered device only once per customer', async () => {
  const { service, sent } = setup(true);
  await service.onDeviceRegistered('u1', 'token-a', 0);
  await service.onDeviceRegistered('u1', 'token-b', 0);
  expect(sent.map((m) => m.title)).toEqual(
    WELCOME_MESSAGES.map((m) => m.title),
  );
  expect(sent.every((m) => m.destinations[0] === 'token-a')).toBe(true);
});

it('sends to each new customer', async () => {
  const { service, sent } = setup(true);
  await service.onDeviceRegistered('u1', 'a', 0);
  await service.onDeviceRegistered('u2', 'b', 0);
  expect(sent).toHaveLength(WELCOME_MESSAGES.length * 2);
});

it('does nothing when WELCOME_PUSH is off', async () => {
  const { service, sent } = setup(false);
  await service.onDeviceRegistered('u1', 'a', 0);
  expect(sent).toHaveLength(0);
});
