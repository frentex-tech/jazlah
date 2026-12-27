import { Logger } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import {
  GeideaPaymentProvider,
  geideaTimestamp,
  mapGeideaStatus,
  moneyFromGeidea,
  signCallback,
  signRefund,
  signSessionRequest,
  type GeideaFetch,
} from './geidea.provider';

/** Obviously fake credentials: no test carries a real key. */
const PUBLIC_KEY = 'test-public-key';
const API_PASSWORD = 'test-api-password';
const BASIC = Buffer.from(`${PUBLIC_KEY}:${API_PASSWORD}`).toString('base64');
const PAYMENT_ID = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';
const ORDER_ID = '11111111-2222-4333-8444-555555555555';
const TIMESTAMP = '2026/12/01 08:00:00';
const AT = new Date('2026-12-01T08:00:00Z');

/*
 * Fixed vectors, computed once with Node's crypto (HMAC-SHA256 keyed with
 * 'test-api-password', base64) over the documented concatenations:
 *   session:  'test-public-key' + '19.99' + 'SAR' + PAYMENT_ID + TIMESTAMP
 *   callback: 'test-public-key' + '19.99' + 'SAR' + ORDER_ID + 'Success' + PAYMENT_ID + TIMESTAMP
 *   refund:   TIMESTAMP + 'test-public-key' + '19.99' + ORDER_ID
 */
const SESSION_SIGNATURE = 'YoEL6awAJPYzSpzalHOnxoMGjQKDa+PE5f92fly2V7g=';
const CALLBACK_SIGNATURE = '7pUcBsb4QC+Refp9riS1tNsTtf2NGlRIovJyx0Fvns8=';
const REFUND_SIGNATURE = 'kJTO9Y3a0ydQ4TU59MImNnCNUcMRIYUZvTUQnJS1/1o=';

type Call = {
  url: string;
  init: RequestInit;
  body: Record<string, unknown> | null;
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function order(overrides: Record<string, unknown> = {}) {
  return {
    orderId: ORDER_ID,
    amount: 19.99,
    currency: 'SAR',
    status: 'Success',
    detailedStatus: 'Paid',
    merchantReferenceId: PAYMENT_ID,
    totalRefundedAmount: 0,
    createdDate: '2026-12-01T08:01:00.0000000',
    ...overrides,
  };
}

function orders(...list: unknown[]) {
  return json({
    orders: list,
    responseCode: '000',
    detailedResponseCode: '000',
  });
}

function setUp(...replies: (Response | Error)[]) {
  return setUpWith(false, ...replies);
}

function setUpWith(
  sessionDiagnostics: boolean,
  ...replies: (Response | Error)[]
) {
  const calls: Call[] = [];
  const http: GeideaFetch = (url, init) => {
    calls.push({
      url,
      init,
      body:
        typeof init.body === 'string'
          ? (JSON.parse(init.body) as Record<string, unknown>)
          : null,
    });
    const reply = replies.shift();
    if (reply === undefined) return Promise.reject(new Error('no reply'));
    return reply instanceof Error
      ? Promise.reject(reply)
      : Promise.resolve(reply);
  };
  const provider = new GeideaPaymentProvider(
    {
      publicKey: PUBLIC_KEY,
      apiPassword: API_PASSWORD,
      baseUrl: 'https://geidea.test',
      hppBaseUrl: 'https://hpp.geidea.test',
      callbackUrl: 'https://api.jazla.test/v1/webhooks/payments/geidea',
      sessionDiagnostics,
      logoUrl: 'https://jazla.test/images/logo-payment.png',
    },
    http,
    () => AT,
    () => Promise.resolve(),
  );
  return { provider, calls };
}

function callbackBody(
  overrides: Record<string, unknown> = {},
  signature = CALLBACK_SIGNATURE,
) {
  return Buffer.from(
    JSON.stringify({
      order: {
        orderId: ORDER_ID,
        amount: 19.99,
        currency: 'SAR',
        status: 'Success',
        detailedStatus: 'Paid',
        merchantReferenceId: PAYMENT_ID,
        ...overrides,
      },
      responseCode: '000',
      detailedResponseCode: '000',
      signature,
      timeStamp: TIMESTAMP,
    }),
  );
}

async function unavailable(promise: Promise<unknown>) {
  await expect(promise).rejects.toBeInstanceOf(AppError);
  await promise.catch((error: unknown) => {
    expect((error as AppError).code).toBe(ErrorCode.SERVICE_UNAVAILABLE);
  });
}

describe('GeideaPaymentProvider', () => {
  const logged: unknown[][] = [];
  beforeEach(() => {
    logged.length = 0;
    for (const level of ['log', 'warn', 'error'] as const) {
      jest
        .spyOn(Logger.prototype, level)
        .mockImplementation((...args: unknown[]) => {
          logged.push([level, ...args]);
        });
    }
  });
  afterEach(() => {
    jest.restoreAllMocks();
    // Secrets never reach a log line.
    const text = JSON.stringify(logged);
    expect(text).not.toContain(API_PASSWORD);
    expect(text).not.toContain(BASIC);
  });

  describe('signatures (fixed vectors)', () => {
    it('signs a session request', () => {
      expect(
        signSessionRequest(API_PASSWORD, {
          publicKey: PUBLIC_KEY,
          amount: '19.99',
          currency: 'SAR',
          merchantReferenceId: PAYMENT_ID,
          timestamp: TIMESTAMP,
        }),
      ).toBe(SESSION_SIGNATURE);
    });

    it('signs a callback', () => {
      expect(
        signCallback(API_PASSWORD, {
          publicKey: PUBLIC_KEY,
          amount: '19.99',
          currency: 'SAR',
          orderId: ORDER_ID,
          status: 'Success',
          merchantReferenceId: PAYMENT_ID,
          timestamp: TIMESTAMP,
        }),
      ).toBe(CALLBACK_SIGNATURE);
    });

    it('signs a refund', () => {
      expect(
        signRefund(API_PASSWORD, {
          timestamp: TIMESTAMP,
          publicKey: PUBLIC_KEY,
          refundAmount: '19.99',
          orderId: ORDER_ID,
        }),
      ).toBe(REFUND_SIGNATURE);
    });

    it('formats the timestamp as Y/m/d H:i:s in UTC', () => {
      expect(geideaTimestamp(new Date('2026-02-03T04:05:06.789Z'))).toBe(
        '2026/02/03 04:05:06',
      );
    });
  });

  describe('amounts', () => {
    it.each([
      [19.99, 1999],
      [20, 2000],
      [0.01, 1],
      [0, 0],
      ['20.00', 2000],
    ])('reads %p SAR as %p halalas', (amount, halalas) => {
      expect(moneyFromGeidea(amount, 'SAR').equals(Money.of(halalas))).toBe(
        true,
      );
    });

    it.each([
      [19.999, 'SAR'],
      [-1, 'SAR'],
      [Number.NaN, 'SAR'],
      ['19.9', 'SAR'],
      [19.99, 'USD'],
      [19.99, undefined],
      [null, 'SAR'],
    ])('refuses %p %p', (amount, currency) => {
      expect(() => moneyFromGeidea(amount, currency)).toThrow();
    });

    it('sends halalas as a two-decimal number signed from the Money string', async () => {
      const { provider, calls } = setUp(
        json({ session: { id: 'session-1' }, responseCode: '000' }),
      );
      await provider.createIntent({
        paymentId: PAYMENT_ID,
        amount: Money.of(2000),
        returnUrl: 'https://api.jazla.test/return',
        callbackUrl: 'https://api.jazla.test/v1/webhooks/payments/geidea',
        lang: 'ar',
      });
      expect(calls[0]?.body).toMatchObject({ amount: 20 });
      expect(calls[0]?.body?.signature).toBe(
        signSessionRequest(API_PASSWORD, {
          publicKey: PUBLIC_KEY,
          amount: '20.00',
          currency: 'SAR',
          merchantReferenceId: PAYMENT_ID,
          timestamp: TIMESTAMP,
        }),
      );
    });
  });

  describe('status mapping', () => {
    it.each([
      ['Success', 'Paid', 'captured', 'known'],
      ['Success', 'Captured', 'captured', 'known'],
      ['Failed', 'Paid', 'failed', 'known'],
      ['Success', 'Refunded', 'refunded', 'known'],
      ['Success', 'PartiallyRefunded', 'initiated', 'partial-refund'],
      ['Failed', 'OrderFailed', 'failed', 'known'],
      ['Failed', 'PayFailed', 'failed', 'known'],
      ['InProgress', 'PayFailed', 'failed', 'known'],
      ['InProgress', 'OrderFailed', 'failed', 'known'],
      ['InProgress', null, 'initiated', 'known'],
      ['Success', null, 'initiated', 'unrecognised'],
      ['Success', 'Authorized', 'initiated', 'unrecognised'],
      ['Pending', 'Paid', 'initiated', 'unrecognised'],
      [null, null, 'initiated', 'unrecognised'],
    ])('%p / %p → %p (%p)', (status, detailed, expected, kind) => {
      expect(mapGeideaStatus(status, detailed)).toEqual({
        status: expected,
        kind,
      });
    });
  });

  describe('createIntent', () => {
    it('opens a session keyed by the payment ID and answers the hosted page', async () => {
      const { provider, calls } = setUp(
        json({ session: { id: 'session-1' }, responseCode: '000' }),
      );
      await expect(
        provider.createIntent({
          paymentId: PAYMENT_ID,
          amount: Money.of(1999),
          returnUrl: 'https://api.jazla.test/return',
          callbackUrl: 'https://api.jazla.test/v1/webhooks/payments/geidea',
          lang: 'en',
        }),
      ).resolves.toEqual({
        providerRef: PAYMENT_ID,
        redirectUrl: 'https://hpp.geidea.test/hpp/checkout/?session-1',
      });
      expect(calls[0]?.url).toBe(
        'https://geidea.test/payment-intent/api/v2/direct/session',
      );
      expect(calls[0]?.init.headers).toMatchObject({
        authorization: `Basic ${BASIC}`,
      });
      expect(calls[0]?.body).toEqual({
        amount: 19.99,
        currency: 'SAR',
        timestamp: TIMESTAMP,
        merchantReferenceId: PAYMENT_ID,
        signature: SESSION_SIGNATURE,
        paymentOperation: 'Pay',
        language: 'en',
        callbackUrl: 'https://api.jazla.test/v1/webhooks/payments/geidea',
        returnUrl: 'https://api.jazla.test/return',
        appearance: {
          merchant: {
            name: 'Jazla',
            logoUrl: 'https://jazla.test/images/logo-payment.png',
          },
          styles: { headerColor: '#4A0D18' },
        },
      });
    });

    it.each(['ar', 'en'] as const)(
      'sends the ASCII merchant name for lang=%s, which Geidea requires',
      async (lang) => {
        const { provider, calls } = setUp(
          json({ session: { id: 'session-1' }, responseCode: '000' }),
        );
        await provider.createIntent({
          paymentId: PAYMENT_ID,
          amount: Money.of(1999),
          returnUrl: 'https://api.jazla.test/return',
          callbackUrl: 'https://api.jazla.test/v1/webhooks/payments/geidea',
          lang,
        });
        const body = calls[0]?.body as {
          appearance: { merchant: { name: string } };
        };
        expect(body.appearance.merchant.name).toBe('Jazla');
        expect(body.appearance.merchant.name).toMatch(/^[\x20-\x7E]+$/);
      },
    );

    it.each([
      [
        'a timeout',
        new DOMException('The operation timed out.', 'TimeoutError'),
      ],
      ['a lost connection', new TypeError('fetch failed')],
      ['a server error', json({ responseCode: '999' }, 500)],
      [
        'a refusal',
        json({ responseCode: '100', detailedResponseCode: '100' }, 400),
      ],
      ['a success without a session', json({ responseCode: '000' })],
    ])(
      'surfaces %s as the ambiguous SERVICE_UNAVAILABLE, once',
      async (_label, reply) => {
        const { provider, calls } = setUp(reply);
        await unavailable(
          provider.createIntent({
            paymentId: PAYMENT_ID,
            amount: Money.of(1999),
            returnUrl: 'https://api.jazla.test/return',
            callbackUrl: 'https://api.jazla.test/v1/webhooks/payments/geidea',
            lang: 'en',
          }),
        );
        expect(calls).toHaveLength(1);
      },
    );
  });

  describe('failure logs', () => {
    const intent = {
      paymentId: PAYMENT_ID,
      amount: Money.of(1999),
      returnUrl: 'https://api.jazla.test/return',
      callbackUrl: 'https://api.jazla.test/v1/webhooks/payments/geidea',
      lang: 'en',
    } as const;
    const refusal = {
      responseCode: '110',
      responseMessage: 'Integration error',
      detailedResponseCode: '078',
      detailedResponseMessage: 'Example detailed message from Geidea',
    };
    const failureLine = () =>
      logged.find(
        ([level, , message]) =>
          level === 'warn' &&
          (message === 'Geidea call failed' ||
            message === 'Geidea refused the call'),
      );

    it.each([
      ['a 200 with a failure code', json(refusal), 'Geidea call failed'],
      ['a 400', json(refusal, 400), 'Geidea refused the call'],
    ])(
      "logs Geidea's codes and messages for %s, without the request",
      async (_label, reply, message) => {
        const { provider } = setUp(reply);
        await unavailable(provider.createIntent(intent));
        const line = failureLine();
        expect(line?.[2]).toBe(message);
        expect(line?.[1]).toMatchObject({ operation: 'session', ...refusal });
        expect(line?.[1]).not.toHaveProperty('sentFields');
        expect(JSON.stringify(line)).not.toContain(SESSION_SIGNATURE);
        expect(JSON.stringify(line)).not.toContain('callbackUrl');
      },
    );

    it('caps a long Geidea message', async () => {
      const { provider } = setUp(
        json({ responseCode: '110', responseMessage: 'x'.repeat(1000) }),
      );
      await unavailable(provider.createIntent(intent));
      expect(
        (failureLine()?.[1] as { responseMessage: string }).responseMessage,
      ).toHaveLength(300);
    });

    it.each([
      ['a 200 with a failure code', json(refusal)],
      ['a 400', json(refusal, 400)],
    ])(
      'with diagnostics on, also logs the sent field names and the non-secret values for %s',
      async (_label, reply) => {
        const { provider } = setUpWith(true, reply);
        await unavailable(provider.createIntent(intent));
        const line = failureLine();
        expect(line?.[1]).toMatchObject({
          ...refusal,
          sentFields: [
            'amount',
            'currency',
            'timestamp',
            'merchantReferenceId',
            'signature',
            'paymentOperation',
            'language',
            'callbackUrl',
            'returnUrl',
            'appearance',
          ],
          sentTimestamp: TIMESTAMP,
          sentCallbackUrl: intent.callbackUrl,
          sentReturnUrl: intent.returnUrl,
          sentCurrency: 'SAR',
          sentAmount: 19.99,
        });
        const text = JSON.stringify(line);
        expect(text).not.toContain(SESSION_SIGNATURE);
        expect(text).not.toContain(PUBLIC_KEY);
      },
    );
  });

  describe('callbacks', () => {
    it('accepts a correctly signed callback', () => {
      const { provider } = setUp();
      expect(provider.verifyWebhook({}, callbackBody())).toBe(true);
    });

    it.each([
      ['a tampered amount', callbackBody({ amount: 1999 })],
      ['a tampered status', callbackBody({ status: 'Failed' })],
      ['a tampered reference', callbackBody({ merchantReferenceId: ORDER_ID })],
      ['a wrong signature', callbackBody({}, SESSION_SIGNATURE)],
      ['a truncated signature', callbackBody({}, 'AAAA')],
      ['an inexact amount', callbackBody({ amount: 19.999 })],
      ['another currency', callbackBody({ currency: 'USD' })],
      ['a body that is not JSON', Buffer.from('not json')],
    ])('rejects %s', (_label, body) => {
      const { provider } = setUp();
      expect(provider.verifyWebhook({}, body)).toBe(false);
    });

    it('reads the callback keyed by our payment ID', () => {
      const { provider } = setUp();
      const event = provider.parseWebhook(callbackBody());
      expect(event).toMatchObject({
        eventId: `${ORDER_ID}:Success:Paid`,
        providerRef: PAYMENT_ID,
        merchantReferenceId: PAYMENT_ID,
        status: 'captured',
      });
      expect(event.amount.equals(Money.of(1999))).toBe(true);
    });

    it('reads a refund callback as refunded, never as a capture', () => {
      const { provider } = setUp();
      expect(
        provider.parseWebhook(callbackBody({ detailedStatus: 'Refunded' }))
          .status,
      ).toBe('refunded');
    });
  });

  describe('getStatus', () => {
    it('looks orders up by our payment ID and reports a paid one as captured', async () => {
      const { provider, calls } = setUp(orders(order()));
      const status = await provider.getStatus({ providerRef: PAYMENT_ID });
      expect(calls[0]?.url).toBe(
        `https://geidea.test/pgw/api/v1/direct/order?MerchantReferenceId=${PAYMENT_ID}`,
      );
      expect(status).toMatchObject({
        providerRef: PAYMENT_ID,
        status: 'captured',
        redirectUrl: null,
      });
      expect(status?.amount.equals(Money.of(1999))).toBe(true);
    });

    it('answers null while Geidea holds no order for the attempt', async () => {
      const { provider } = setUp(orders());
      await expect(
        provider.getStatus({ merchantReferenceId: PAYMENT_ID }),
      ).resolves.toBeNull();
    });

    it('ignores orders of another reference', async () => {
      const { provider } = setUp(
        orders(order({ merchantReferenceId: ORDER_ID })),
      );
      await expect(
        provider.getStatus({ providerRef: PAYMENT_ID }),
      ).resolves.toBeNull();
    });

    it('prefers a paid order over a later failed one', async () => {
      const { provider } = setUp(
        orders(
          order(),
          order({
            orderId: 'later',
            status: 'Failed',
            detailedStatus: 'OrderFailed',
            createdDate: '2026-12-01T08:05:00.0000000',
          }),
        ),
      );
      await expect(
        provider.getStatus({ providerRef: PAYMENT_ID }),
      ).resolves.toMatchObject({
        status: 'captured',
      });
    });

    it('reports two paid orders once, as captured, and logs a possible double charge', async () => {
      const { provider } = setUp(orders(order(), order({ orderId: 'second' })));
      await expect(
        provider.getStatus({ providerRef: PAYMENT_ID }),
      ).resolves.toMatchObject({
        status: 'captured',
      });
      expect(logged).toContainEqual([
        'error',
        { paymentId: PAYMENT_ID, paidOrders: 2 },
        'Geidea reports more than one paid order for one attempt',
      ]);
    });

    it('reads a declined hosted page attempt as failed', async () => {
      const { provider } = setUp(
        orders(order({ status: 'InProgress', detailedStatus: 'PayFailed' })),
      );
      await expect(
        provider.getStatus({ providerRef: PAYMENT_ID }),
      ).resolves.toMatchObject({
        status: 'failed',
      });
    });

    it('otherwise uses the latest order', async () => {
      const { provider } = setUp(
        orders(
          order({ status: 'Failed', detailedStatus: 'OrderFailed' }),
          order({
            orderId: 'later',
            status: 'InProgress',
            detailedStatus: null,
            createdDate: '2026-12-01T08:05:00.0000000',
          }),
        ),
      );
      await expect(
        provider.getStatus({ providerRef: PAYMENT_ID }),
      ).resolves.toMatchObject({
        status: 'initiated',
      });
    });

    it('keeps a partial refund made outside JAZLA initiated and logs it as an error', async () => {
      const { provider } = setUp(
        orders(order({ detailedStatus: 'PartiallyRefunded' })),
      );
      await expect(
        provider.getStatus({ providerRef: PAYMENT_ID }),
      ).resolves.toMatchObject({
        status: 'initiated',
      });
      expect(logged).toContainEqual([
        'error',
        { paymentId: PAYMENT_ID },
        'Geidea reports a partial refund made outside JAZLA',
      ]);
    });

    it('keeps an unrecognised status initiated and logs the raw status', async () => {
      const { provider } = setUp(
        orders(order({ status: 'Weird', detailedStatus: 'New' })),
      );
      await expect(
        provider.getStatus({ providerRef: PAYMENT_ID }),
      ).resolves.toMatchObject({
        status: 'initiated',
      });
      expect(logged).toContainEqual([
        'warn',
        {
          paymentId: PAYMENT_ID,
          geideaStatus: 'Weird',
          geideaDetailedStatus: 'New',
        },
        'Unrecognised Geidea order status',
      ]);
    });

    it.each([
      ['an inexact amount', order({ amount: 19.999 })],
      ['another currency', order({ currency: 'EGP' })],
    ])('refuses %s', async (_label, reply) => {
      const { provider } = setUp(orders(reply));
      await unavailable(provider.getStatus({ providerRef: PAYMENT_ID }));
    });

    it.each([new TypeError('drop'), json({}, 503)])(
      'recovers a transient status error %#',
      async (failure) => {
        const { provider, calls } = setUp(failure, orders(order()));
        expect(
          (await provider.getStatus({ providerRef: PAYMENT_ID }))?.status,
        ).toBe('captured');
        expect(calls).toHaveLength(2);
      },
    );
    it.each([
      [new TypeError('drop'), 2],
      [new DOMException('timeout', 'TimeoutError'), 1],
      [json({}, 400), 1],
    ] as const)('limits status attempts %#', async (failure, count) => {
      const { provider, calls } = setUp(failure, new TypeError('drop'));
      await unavailable(provider.getStatus({ providerRef: PAYMENT_ID }));
      expect(calls).toHaveLength(count);
    });
    it.each([false, true])(
      'never repeats a dropped refund after status retry=%s',
      async (retry) => {
        const { provider, calls } = setUp(
          ...(retry ? [new TypeError('drop')] : []),
          orders(order()),
          new TypeError('drop'),
        );
        await unavailable(
          provider.refund(PAYMENT_ID, PAYMENT_ID, Money.of(750)),
        );
        expect(calls.map((c) => c.init.method)).toEqual(
          retry ? ['GET', 'GET', 'POST'] : ['GET', 'POST'],
        );
      },
    );
    it('surfaces a failed lookup as SERVICE_UNAVAILABLE', async () => {
      const { provider } = setUp(json({ responseCode: '500' }, 503));
      await unavailable(provider.getStatus({ providerRef: PAYMENT_ID }));
    });
  });

  describe('refund', () => {
    it('queries first, then refunds the paid order to our webhook', async () => {
      const { provider, calls } = setUp(
        orders(order()),
        json({
          order: order({ detailedStatus: 'Refunded' }),
          responseCode: '000',
        }),
      );
      await expect(
        provider.refund(PAYMENT_ID, PAYMENT_ID, Money.of(1999)),
      ).resolves.toEqual({ providerRef: ORDER_ID, status: 'refunded' });
      expect(calls.map(({ init }) => init.method)).toEqual(['GET', 'POST']);
      expect(calls[1]?.url).toBe(
        'https://geidea.test/pgw/api/v2/direct/refund',
      );
      expect(calls[1]?.body).toEqual({
        orderId: ORDER_ID,
        callbackUrl: 'https://api.jazla.test/v1/webhooks/payments/geidea',
        refundAmount: 19.99,
        timestamp: TIMESTAMP,
        signature: REFUND_SIGNATURE,
      });
    });

    it('a retried refund queries first and does not refund twice', async () => {
      const { provider, calls } = setUp(
        orders(order()),
        new DOMException('The operation timed out.', 'TimeoutError'),
        orders(
          order({ detailedStatus: 'Refunded', totalRefundedAmount: 19.99 }),
        ),
      );
      await unavailable(
        provider.refund(PAYMENT_ID, PAYMENT_ID, Money.of(1999)),
      );
      await expect(
        provider.refund(PAYMENT_ID, PAYMENT_ID, Money.of(1999)),
      ).resolves.toEqual({ providerRef: ORDER_ID, status: 'refunded' });
      expect(calls.map(({ init }) => init.method)).toEqual([
        'GET',
        'POST',
        'GET',
      ]);
    });

    it('does not treat a partial earlier refund as done', async () => {
      const { provider, calls } = setUp(
        orders(
          order({
            detailedStatus: 'PartiallyRefunded',
            totalRefundedAmount: 5,
          }),
        ),
        json({ responseCode: '000' }),
      );
      await provider.refund(PAYMENT_ID, PAYMENT_ID, Money.of(1999));
      expect(calls.map(({ init }) => init.method)).toEqual(['GET', 'POST']);
    });

    it('sends a second partial refund, and skips it once Geidea holds it (QA H-7)', async () => {
      const partly = (total: number) =>
        orders(
          order({
            detailedStatus: 'PartiallyRefunded',
            totalRefundedAmount: total,
          }),
        );
      const first = setUp(partly(5), json({ responseCode: '000' }));
      await first.provider.refund(
        PAYMENT_ID,
        PAYMENT_ID,
        Money.of(1000),
        Money.of(500),
      );
      expect(first.calls.map(({ init }) => init.method)).toEqual([
        'GET',
        'POST',
      ]);
      const repeat = setUp(partly(15));
      await expect(
        repeat.provider.refund(
          PAYMENT_ID,
          PAYMENT_ID,
          Money.of(1000),
          Money.of(500),
        ),
      ).resolves.toEqual({ providerRef: ORDER_ID, status: 'refunded' });
      expect(repeat.calls.map(({ init }) => init.method)).toEqual(['GET']);
    });

    it('sends a second partial refund smaller than the first (300 then 200 SAR)', async () => {
      const { provider, calls } = setUp(
        orders(
          order({
            amount: 1000,
            detailedStatus: 'PartiallyRefunded',
            totalRefundedAmount: 300,
          }),
        ),
        json({ responseCode: '000' }),
      );
      await expect(
        provider.refund(
          PAYMENT_ID,
          PAYMENT_ID,
          Money.of(20_000),
          Money.of(30_000),
        ),
      ).resolves.toEqual({ providerRef: ORDER_ID, status: 'refunded' });
      expect(calls.map(({ init }) => init.method)).toEqual(['GET', 'POST']);
      expect(calls[1]?.body).toMatchObject({ refundAmount: 200 });
    });

    it('fails, and logs, when Geidea holds no paid order', async () => {
      const { provider, calls } = setUp(
        orders(order({ status: 'Failed', detailedStatus: 'OrderFailed' })),
      );
      await unavailable(
        provider.refund(PAYMENT_ID, PAYMENT_ID, Money.of(1999)),
      );
      expect(calls).toHaveLength(1);
      expect(logged).toContainEqual([
        'error',
        { paymentId: PAYMENT_ID },
        'Geidea refund found no paid order',
      ]);
    });

    it('surfaces a refused refund as SERVICE_UNAVAILABLE without leaking credentials', async () => {
      const { provider } = setUp(
        orders(order()),
        json({ responseCode: '210', detailedResponseCode: '210' }, 400),
      );
      const failure = provider.refund(PAYMENT_ID, PAYMENT_ID, Money.of(1999));
      await unavailable(failure);
      await failure.catch((error: unknown) => {
        expect(JSON.stringify(error)).not.toContain(API_PASSWORD);
        expect(String((error as Error).message)).not.toContain(API_PASSWORD);
      });
    });

    it('succeeds on a partial refund and sends exact SAR decimal refundAmount', async () => {
      const { provider, calls } = setUp(
        orders(order({ amount: 19.99, totalRefundedAmount: 0 })),
        json({
          order: order({
            detailedStatus: 'PartiallyRefunded',
            totalRefundedAmount: 7.5,
          }),
          responseCode: '000',
        }),
      );
      await expect(
        provider.refund(PAYMENT_ID, PAYMENT_ID, Money.of(750)),
      ).resolves.toEqual({ providerRef: ORDER_ID, status: 'refunded' });
      expect(calls.map(({ init }) => init.method)).toEqual(['GET', 'POST']);
      expect(calls[1]?.body).toMatchObject({
        orderId: ORDER_ID,
        refundAmount: 7.5,
      });
    });

    it('keeps a partial refund retryable on network timeout', async () => {
      const { provider } = setUp(
        orders(order({ amount: 19.99, totalRefundedAmount: 0 })),
        new DOMException('The operation timed out.', 'TimeoutError'),
      );
      await unavailable(provider.refund(PAYMENT_ID, PAYMENT_ID, Money.of(750)));
    });

    it('parses PartiallyRefunded webhook callback as initiated and Refunded as refunded', () => {
      const { provider } = setUp();
      const partialRaw = callbackBody({ detailedStatus: 'PartiallyRefunded' });
      expect(provider.verifyWebhook({}, partialRaw)).toBe(true);
      expect(provider.parseWebhook(partialRaw)).toMatchObject({
        status: 'initiated',
        eventId: `${ORDER_ID}:Success:PartiallyRefunded`,
      });

      const fullRaw = callbackBody({ detailedStatus: 'Refunded' });
      expect(provider.verifyWebhook({}, fullRaw)).toBe(true);
      expect(provider.parseWebhook(fullRaw)).toMatchObject({
        status: 'refunded',
        eventId: `${ORDER_ID}:Success:Refunded`,
      });
    });
  });
});
