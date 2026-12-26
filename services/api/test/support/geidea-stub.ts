import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { geideaTimestamp, signCallback } from '@integrations/payments/testing';

/** Obviously fake merchant credentials shared by the stub and the app under test. */
export const GEIDEA_STUB_CREDENTIALS = {
  publicKey: 'stub-public-key',
  apiPassword: 'stub-api-password',
} as const;

type StubOrder = {
  orderId: string;
  amount: number;
  currency: 'SAR';
  status: string;
  detailedStatus: string | null;
  merchantReferenceId: string;
  totalRefundedAmount: number;
  createdDate: string;
};

type Session = {
  id: string;
  merchantReferenceId: string;
  amount: number;
  callbackUrl: string;
};

/**
 * A local HTTP stand-in for Geidea Checkout v2 (session, orders by merchant reference,
 * refund), shaped like the documented responses. CI has no Geidea access: e2e tests point
 * GEIDEA_BASE_URL here. `pay` creates a paid order the way a customer on the hosted page
 * would; `callback` builds a body signed with the stub's (fake) API password.
 */
export class GeideaStub {
  readonly sessions: Session[] = [];
  readonly orders: StubOrder[] = [];
  readonly requests: { method: string; path: string; body: unknown }[] = [];
  private server: Server | null = null;
  private counter = 0;

  async start(): Promise<string> {
    this.server = createServer((request, response) => {
      void this.handle(request).then(({ status, body }) => {
        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(JSON.stringify(body));
      });
    });
    await new Promise<void>((resolve) =>
      this.server?.listen(0, '127.0.0.1', resolve),
    );
    const { port } = this.server.address() as AddressInfo;
    return `http://127.0.0.1:${port}`;
  }

  async stop(): Promise<void> {
    await new Promise<void>((resolve) => this.server?.close(() => resolve()));
  }

  /** The customer pays on the hosted page: Geidea now holds a paid order. */
  pay(merchantReferenceId: string): StubOrder {
    const session = this.sessions.find(
      (candidate) => candidate.merchantReferenceId === merchantReferenceId,
    );
    if (session === undefined) throw new Error('No Geidea session');
    const paid: StubOrder = {
      // Unique per run: the webhook's idempotency keys (`payment-webhook`) outlive a run.
      orderId: randomUUID(),
      amount: session.amount,
      currency: 'SAR',
      status: 'Success',
      detailedStatus: 'Paid',
      merchantReferenceId,
      totalRefundedAmount: 0,
      createdDate: `2026-12-01T08:00:${String(++this.counter).padStart(2, '0')}.0000000`,
    };
    this.orders.push(paid);
    return paid;
  }

  /**
   * A failed attempt under the same reference: how the sandbox reads a declined hosted
   * page (`Failed`/`OrderFailed`, and `InProgress`/`PayFailed` while the session stays
   * retryable). Used for stale failure callbacks after a later success.
   */
  fail(merchantReferenceId: string, detailedStatus = 'OrderFailed'): StubOrder {
    const session = this.sessions.find(
      (candidate) => candidate.merchantReferenceId === merchantReferenceId,
    );
    if (session === undefined) throw new Error('No Geidea session');
    const failed: StubOrder = {
      orderId: randomUUID(),
      amount: session.amount,
      currency: 'SAR',
      status: detailedStatus === 'PayFailed' ? 'InProgress' : 'Failed',
      detailedStatus,
      merchantReferenceId,
      totalRefundedAmount: 0,
      createdDate: `2026-12-01T08:01:${String(++this.counter).padStart(2, '0')}.0000000`,
    };
    this.orders.push(failed);
    return failed;
  }

  /** A callback for `order` as it stands, signed as Geidea would sign it. */
  callback(
    order: StubOrder,
    apiPassword: string = GEIDEA_STUB_CREDENTIALS.apiPassword,
  ) {
    const timeStamp = geideaTimestamp(new Date('2026-12-01T08:00:00Z'));
    return JSON.stringify({
      order: {
        orderId: order.orderId,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
        detailedStatus: order.detailedStatus,
        merchantReferenceId: order.merchantReferenceId,
      },
      responseCode: '000',
      detailedResponseCode: '000',
      timeStamp,
      signature: signCallback(apiPassword, {
        publicKey: GEIDEA_STUB_CREDENTIALS.publicKey,
        amount: order.amount.toFixed(2),
        currency: order.currency,
        orderId: order.orderId,
        status: order.status,
        merchantReferenceId: order.merchantReferenceId,
        timestamp: timeStamp,
      }),
    });
  }

  refunds(): number {
    return this.requests.filter(
      ({ path }) => path === '/pgw/api/v2/direct/refund',
    ).length;
  }

  private async handle(
    request: IncomingMessage,
  ): Promise<{ status: number; body: unknown }> {
    const url = new URL(request.url ?? '/', 'http://stub');
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    const raw = Buffer.concat(chunks).toString('utf8');
    const body: unknown = raw === '' ? null : JSON.parse(raw);
    this.requests.push({
      method: request.method ?? '',
      path: url.pathname,
      body,
    });
    const expected = `Basic ${Buffer.from(
      `${GEIDEA_STUB_CREDENTIALS.publicKey}:${GEIDEA_STUB_CREDENTIALS.apiPassword}`,
    ).toString('base64')}`;
    if (request.headers.authorization !== expected) {
      return { status: 401, body: { responseCode: '401' } };
    }
    if (url.pathname === '/payment-intent/api/v2/direct/session') {
      const payload = body as {
        merchantReferenceId: string;
        amount: number;
        callbackUrl: string;
      };
      const session = {
        id: `session-${++this.counter}`,
        merchantReferenceId: payload.merchantReferenceId,
        amount: payload.amount,
        callbackUrl: payload.callbackUrl,
      };
      this.sessions.push(session);
      return {
        status: 200,
        body: { session: { id: session.id }, responseCode: '000' },
      };
    }
    if (url.pathname === '/pgw/api/v1/direct/order') {
      const reference = url.searchParams.get('MerchantReferenceId');
      return {
        status: 200,
        body: {
          orders: this.orders.filter(
            (candidate) => candidate.merchantReferenceId === reference,
          ),
          responseCode: '000',
          detailedResponseCode: '000',
        },
      };
    }
    if (url.pathname === '/pgw/api/v2/direct/refund') {
      const payload = body as { orderId: string; refundAmount: number };
      const target = this.orders.find(
        (candidate) => candidate.orderId === payload.orderId,
      );
      if (target === undefined)
        return { status: 400, body: { responseCode: '400' } };
      target.totalRefundedAmount += payload.refundAmount;
      target.detailedStatus =
        target.totalRefundedAmount >= target.amount
          ? 'Refunded'
          : 'PartiallyRefunded';
      return { status: 200, body: { order: target, responseCode: '000' } };
    }
    return { status: 404, body: { responseCode: '404' } };
  }
}
