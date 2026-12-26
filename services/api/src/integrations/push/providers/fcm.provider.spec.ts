import { PushService } from '../push.service';
import type { PushMessage } from '../push.types';
import { FcmPushProvider } from './fcm.provider';

function setup() {
  const sendEachForMulticast = jest.fn<
    ReturnType<
      ConstructorParameters<typeof FcmPushProvider>[0]['sendEachForMulticast']
    >,
    Parameters<
      ConstructorParameters<typeof FcmPushProvider>[0]['sendEachForMulticast']
    >
  >();
  return {
    sendEachForMulticast,
    provider: new FcmPushProvider({ sendEachForMulticast }),
  };
}

const message: PushMessage = {
  notificationId: 'notification',
  destinations: ['token-one'],
  title: 'Order ready',
  body: 'Your order is ready.',
  data: { route: 'order', id: 'order-id' },
};
const signal = new AbortController().signal;

function failure(code: string, retryAfter?: string) {
  return {
    name: 'FirebaseMessagingError',
    message: 'SDK details may contain private data',
    code,
    hasCode: (candidate: string) => candidate === code,
    toJSON: () => ({}),
    httpResponse:
      retryAfter === undefined
        ? undefined
        : { status: 429, headers: { 'retry-after': retryAfter } },
  };
}

describe('FcmPushProvider', () => {
  it('splits a multicast by the 500-token limit and retains result order', async () => {
    const { provider, sendEachForMulticast } = setup();
    sendEachForMulticast.mockImplementation(({ tokens }) =>
      Promise.resolve({
        responses: tokens.map((token) => ({
          success: true,
          messageId: `id-${token}`,
        })),
        successCount: tokens.length,
        failureCount: 0,
      }),
    );
    const destinations = Array.from({ length: 1001 }, (_, i) => `token-${i}`);
    const results = await provider.send({ ...message, destinations }, signal);
    expect(
      sendEachForMulticast.mock.calls.map(([batch]) => batch.tokens.length),
    ).toEqual([500, 500, 1]);
    expect(results).toEqual(
      destinations.map((destination) => ({
        destination,
        accepted: true,
        messageId: `id-${destination}`,
      })),
    );
  });

  it('preserves both batches when each call finishes within its own timeout', async () => {
    jest.useFakeTimers();
    try {
      const { provider, sendEachForMulticast } = setup();
      sendEachForMulticast.mockImplementation(
        ({ tokens }) =>
          new Promise((resolve) => {
            setTimeout(
              () =>
                resolve({
                  responses: tokens.map(() => ({
                    success: true,
                    messageId: 'accepted',
                  })),
                  successCount: tokens.length,
                  failureCount: 0,
                }),
              6_000,
            );
          }),
      );
      const destinations = Array.from({ length: 501 }, (_, i) => `token-${i}`);
      const pending = new PushService(provider).send(
        { ...message, destinations },
        signal,
      );
      await jest.advanceTimersByTimeAsync(12_000);
      const results = await pending;
      expect(results).toHaveLength(501);
      expect(results.every((result) => result.accepted)).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });

  it.each([
    [{ status: 'NOT_FOUND' }, 'misconfigured'],
    [
      {
        status: 'NOT_FOUND',
        details: [
          {
            '@type': 'type.googleapis.com/google.firebase.fcm.v1.FcmError',
            errorCode: 'UNREGISTERED',
          },
        ],
      },
      'invalid-destination',
    ],
  ])(
    'distinguishes a generic HTTP 404 from an unregistered token',
    async (error, reason) => {
      const { provider, sendEachForMulticast } = setup();
      sendEachForMulticast.mockResolvedValue({
        responses: [
          {
            success: false,
            error: {
              ...failure('messaging/registration-token-not-registered'),
              httpResponse: { status: 404, headers: {}, data: { error } },
            },
          },
        ],
        successCount: 0,
        failureCount: 1,
      });
      await expect(provider.send(message, signal)).resolves.toEqual([
        { destination: 'token-one', accepted: false, reason, retryable: false },
      ]);
    },
  );

  it('sends localized copy, allowlisted data, and transactional platform settings', async () => {
    const { provider, sendEachForMulticast } = setup();
    sendEachForMulticast.mockResolvedValue({
      responses: [{ success: true, messageId: 'accepted-id' }],
      successCount: 1,
      failureCount: 0,
    });
    const data = { route: 'order' as const, id: 'order-id', extra: 'ignored' };
    await provider.send({ ...message, title: 'طلبك جاهز', data }, signal);
    expect(sendEachForMulticast).toHaveBeenCalledWith({
      tokens: ['token-one'],
      notification: { title: 'طلبك جاهز', body: message.body },
      data: message.data,
      android: {
        priority: 'high',
        notification: { channelId: 'transactional' },
      },
      apns: {
        headers: { 'apns-priority': '10', 'apns-push-type': 'alert' },
        payload: { aps: { sound: 'default' } },
      },
    });
  });

  it('stacks a thread: the thread key as the Android tag and the iOS thread-id', async () => {
    const { provider, sendEachForMulticast } = setup();
    sendEachForMulticast.mockResolvedValue({
      responses: [{ success: true, messageId: 'accepted-id' }],
      successCount: 1,
      failureCount: 0,
    });
    await provider.send(
      {
        ...message,
        threadKey: 'chat:conversation-id',
        data: { route: 'chat', id: 'conversation-id' },
      },
      signal,
    );
    expect(sendEachForMulticast).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { route: 'chat', id: 'conversation-id' },
        android: {
          priority: 'high',
          notification: {
            channelId: 'transactional',
            tag: 'chat:conversation-id',
          },
        },
        apns: {
          headers: { 'apns-priority': '10', 'apns-push-type': 'alert' },
          payload: {
            aps: { sound: 'default', 'thread-id': 'chat:conversation-id' },
          },
        },
      }),
    );
  });

  it('flattens a campaign deep link into string data keys', async () => {
    const { provider, sendEachForMulticast } = setup();
    sendEachForMulticast.mockResolvedValue({
      responses: [{ success: true, messageId: 'accepted-id' }],
      successCount: 1,
      failureCount: 0,
    });
    const data = {
      route: 'campaign' as const,
      id: 'campaign-id',
      link: { kind: 'product' as const, id: 'product-id' },
    };
    await provider.send({ ...message, data }, signal);
    expect(sendEachForMulticast).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          route: 'campaign',
          id: 'campaign-id',
          linkKind: 'product',
          linkId: 'product-id',
        },
      }),
    );
  });

  it('sends a buy request notice’s conversation as a string data key (#998)', async () => {
    const { provider, sendEachForMulticast } = setup();
    sendEachForMulticast.mockResolvedValue({
      responses: [{ success: true, messageId: 'accepted-id' }],
      successCount: 1,
      failureCount: 0,
    });
    const data = {
      route: 'feed_buy_request' as const,
      id: 'request-id',
      conversationId: 'conversation-id',
    };
    await provider.send({ ...message, data }, signal);
    expect(sendEachForMulticast).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          route: 'feed_buy_request',
          id: 'request-id',
          conversationId: 'conversation-id',
        },
      }),
    );
  });

  it.each([
    ['messaging/invalid-registration-token', 'invalid-destination', false],
    [
      'messaging/registration-token-not-registered',
      'invalid-destination',
      false,
    ],
    ['messaging/authentication-error', 'misconfigured', false],
    ['messaging/mismatched-credential', 'misconfigured', false],
    ['messaging/third-party-auth-error', 'misconfigured', false],
    ['app/invalid-credential', 'misconfigured', false],
    ['messaging/invalid-argument', 'unavailable', false],
    ['messaging/invalid-recipient', 'unavailable', false],
    ['messaging/invalid-payload', 'unavailable', false],
    ['messaging/invalid-data-payload-key', 'unavailable', false],
    ['messaging/invalid-options', 'unavailable', false],
    ['messaging/invalid-package-name', 'unavailable', false],
    ['messaging/payload-size-limit-exceeded', 'unavailable', false],
    ['messaging/server-unavailable', 'unavailable', true],
    ['messaging/internal-error', 'unavailable', true],
    ['messaging/message-rate-exceeded', 'throttled', true],
    ['messaging/device-message-rate-exceeded', 'throttled', true],
    ['messaging/topics-message-rate-exceeded', 'throttled', true],
    ['messaging/unknown-error', 'unavailable', true],
  ])('maps %s only for the failed token', async (code, reason, retryable) => {
    const { provider, sendEachForMulticast } = setup();
    sendEachForMulticast.mockResolvedValue({
      responses: [
        { success: false, error: failure(code) },
        { success: true, messageId: 'accepted-id' },
      ],
      successCount: 1,
      failureCount: 1,
    });
    await expect(
      provider.send(
        { ...message, destinations: ['token-one', 'token-two'] },
        signal,
      ),
    ).resolves.toEqual([
      { destination: 'token-one', accepted: false, reason, retryable },
      { destination: 'token-two', accepted: true, messageId: 'accepted-id' },
    ]);
  });

  it.each([
    ['app/invalid-credential', 'misconfigured'],
    ['messaging/invalid-registration-token', 'unavailable'],
  ])(
    'keeps a rejected multicast %s separate from per-token failures',
    async (code, reason) => {
      const { provider, sendEachForMulticast } = setup();
      sendEachForMulticast.mockRejectedValue(failure(code));
      await expect(provider.send(message, signal)).resolves.toEqual([
        { destination: 'token-one', accepted: false, reason, retryable: false },
      ]);
    },
  );

  it.each([
    [{ response: { status: 503 } }, 'unavailable'],
    [{ response: { status: 429 } }, 'throttled'],
    [{ code: 'ECONNRESET' }, 'unavailable'],
  ])(
    'retries a transient OAuth failure wrapped as invalid-credential',
    async (cause, reason) => {
      const { provider, sendEachForMulticast } = setup();
      const error = Object.assign(failure('app/invalid-credential'), { cause });
      sendEachForMulticast.mockRejectedValue(error);
      await expect(provider.send(message, signal)).resolves.toEqual([
        { destination: 'token-one', accepted: false, reason, retryable: true },
      ]);
    },
  );

  it.each([
    ['180', 180_000],
    ['Fri, 04 Dec 2026 12:03:00 GMT', 180_000],
    ['invalid', undefined],
  ])(
    'uses Retry-After %s from the SDK response when valid',
    async (header, delay) => {
      jest.useFakeTimers();
      try {
        const now = Date.parse('2026-12-04T12:00:00Z');
        jest.setSystemTime(now);
        const { provider, sendEachForMulticast } = setup();
        sendEachForMulticast.mockResolvedValue({
          responses: [
            {
              success: false,
              error: failure('messaging/message-rate-exceeded', header),
            },
          ],
          successCount: 0,
          failureCount: 1,
        });
        const [result] = await provider.send(message, signal);
        expect(result).toMatchObject({ reason: 'throttled', retryable: true });
        expect(
          result && 'retryAfterAt' in result ? result.retryAfterAt : undefined,
        ).toBe(delay === undefined ? undefined : now + delay);
      } finally {
        jest.useRealTimers();
      }
    },
  );

  it('bounds a stalled SDK call and never starts an aborted send', async () => {
    jest.useFakeTimers();
    try {
      const { provider, sendEachForMulticast } = setup();
      sendEachForMulticast.mockReturnValue(new Promise(() => undefined));
      const pending = provider.send(message, signal);
      await jest.advanceTimersByTimeAsync(8_000);
      const unavailable = [
        {
          destination: 'token-one',
          accepted: false,
          reason: 'unavailable',
          retryable: true,
        },
      ];
      await expect(pending).resolves.toEqual(unavailable);
      await expect(
        provider.send(message, AbortSignal.abort()),
      ).resolves.toEqual(unavailable);
      expect(sendEachForMulticast).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });
});
