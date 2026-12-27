import { createHmac, timingSafeEqual } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { z } from 'zod';
import { Money } from '@common/money/money';
import { paymentProviderUnavailable } from '../payment.errors';
import type { PaymentProvider } from '../payment.port';
import type {
  CreatePaymentIntent,
  PaymentIntent,
  PaymentWebhookEvent,
  PaymentWebhookHeaders,
  ProviderPaymentStatus,
  ProviderRefund,
  ProviderStatus,
} from '../payment.types';

/*
 * Geidea Checkout v2 (KSA). Every request and response shape below follows:
 * - Create Session: https://docs.geidea.net/reference/create-session-v2-1.md
 * - Hosted page and request signature: https://docs.geidea.net/docs/geidea-checkout-v2
 * - Orders by merchant reference: https://docs.geidea.net/reference/fetch-transaction-or-order-by-merchant-reference-1.md
 * - Refund: https://docs.geidea.net/reference/refund-1-1.md, https://docs.geidea.net/docs/refund-2.md
 * - Callbacks and their signature: https://docs.geidea.net/docs/sample-callback-responses.md
 * Our providerRef for a Geidea attempt is our payment ID, sent as merchantReferenceId:
 * Geidea's own order ID exists only once the customer pays (DECISIONS.md, PAY-API-1 #77).
 */

/** How long one Geidea call may take before it counts as an ambiguous failure. */
export const GEIDEA_TIMEOUT_MS = 10_000;

export interface GeideaProviderConfig {
  publicKey: string;
  apiPassword: string;
  baseUrl: string;
  hppBaseUrl: string;
  /** Our webhook route; Geidea posts refund results here too. */
  callbackUrl: string;
  /**
   * GEIDEA_SESSION_DIAGNOSTICS (development and staging only): a failed session also logs
   * the request's field names and its timestamp, callbackUrl, returnUrl, currency and
   * amount. Never the keys or the signature.
   */
  sessionDiagnostics?: boolean;
  /** Our logo on the hosted page, a public PNG; absent until the website's origin is set. */
  logoUrl?: string;
}

/** The brand maroon (`primary-deep` of the design tokens), behind the gold logo. */
const HEADER_COLOR = '#4A0D18';
/** ASCII in every language: Geidea refuses «جزلة» as merchantName (110/045, prod 2026-12-27). */
const MERCHANT_NAME = 'Jazla';

export type GeideaFetch = (url: string, init: RequestInit) => Promise<Response>;

const SUCCESS_CODE = '000';
const PAID = new Set(['Paid', 'Captured']);
/** Observed in the sandbox (2026-12-04): a declined attempt on the hosted page. */
const FAILED_DETAILS = new Set(['PayFailed', 'OrderFailed']);
const REFUNDABLE = new Set([
  'Paid',
  'Captured',
  'PartiallyRefunded',
  'Refunded',
]);

function hmac(apiPassword: string, data: string): string {
  return createHmac('sha256', apiPassword)
    .update(data, 'utf8')
    .digest('base64');
}

/** HMAC-SHA256 (key: API password), base64, over publicKey + amount + currency + merchantReferenceId + timestamp. */
export function signSessionRequest(
  apiPassword: string,
  fields: {
    publicKey: string;
    amount: string;
    currency: string;
    merchantReferenceId: string;
    timestamp: string;
  },
): string {
  return hmac(
    apiPassword,
    `${fields.publicKey}${fields.amount}${fields.currency}${fields.merchantReferenceId}${fields.timestamp}`,
  );
}

/** HMAC-SHA256 (key: API password), base64, over publicKey + amount + currency + orderId + status + merchantReferenceId + timestamp. */
export function signCallback(
  apiPassword: string,
  fields: {
    publicKey: string;
    amount: string;
    currency: string;
    orderId: string;
    status: string;
    merchantReferenceId: string;
    timestamp: string;
  },
): string {
  return hmac(
    apiPassword,
    `${fields.publicKey}${fields.amount}${fields.currency}${fields.orderId}${fields.status}${fields.merchantReferenceId}${fields.timestamp}`,
  );
}

/** HMAC-SHA256 (key: API password), base64, over timestamp + publicKey + refundAmount + orderId. */
export function signRefund(
  apiPassword: string,
  fields: {
    timestamp: string;
    publicKey: string;
    refundAmount: string;
    orderId: string;
  },
): string {
  return hmac(
    apiPassword,
    `${fields.timestamp}${fields.publicKey}${fields.refundAmount}${fields.orderId}`,
  );
}

/** ASSUMPTION: `Y/m/d H:i:s` in UTC, as Geidea's PHP sample formats it; we sign what we send. */
export function geideaTimestamp(at: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${at.getUTCFullYear()}/${pad(at.getUTCMonth() + 1)}/${pad(at.getUTCDate())} ${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())}:${pad(at.getUTCSeconds())}`;
}

/** A Geidea amount (a JSON number, or a string) and currency as Money; anything inexact throws. */
export function moneyFromGeidea(amount: unknown, currency: unknown): Money {
  if (currency !== 'SAR') throw new RangeError('Expected SAR');
  if (typeof amount === 'string') return Money.fromSarDecimal(amount, currency);
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
    throw new RangeError('Expected a nonnegative amount');
  }
  const text = amount.toFixed(2);
  if (Number(text) !== amount) {
    throw new RangeError('Expected at most two decimal digits');
  }
  return Money.fromSarDecimal(text, currency);
}

export type GeideaStatusKind = 'known' | 'partial-refund' | 'unrecognised';

/**
 * Geidea's `status` and `detailedStatus` as our status. The docs give examples, not an
 * enum; the sandbox (2026-12-04) showed: `Success`/`Paid` on capture, `Failed`/
 * `OrderFailed` on a failed attempt, and `InProgress`/`PayFailed` on a declined hosted
 * page attempt whose session stays retryable. Only an explicit Success + Paid/Captured
 * is captured; an explicit failure status or detail reads failed; anything unknown
 * stays initiated.
 */
export function mapGeideaStatus(
  status: string | null | undefined,
  detailedStatus: string | null | undefined,
): { status: ProviderPaymentStatus; kind: GeideaStatusKind } {
  if (
    status === 'Success' &&
    detailedStatus != null &&
    PAID.has(detailedStatus)
  )
    return { status: 'captured', kind: 'known' };
  // ASSUMPTION: a full refund reads `Refunded`; the docs show only `PartiallyRefunded`.
  if (detailedStatus === 'Refunded')
    return { status: 'refunded', kind: 'known' };
  if (detailedStatus === 'PartiallyRefunded')
    return { status: 'initiated', kind: 'partial-refund' };
  if (
    status === 'Failed' ||
    (detailedStatus != null && FAILED_DETAILS.has(detailedStatus))
  )
    return { status: 'failed', kind: 'known' };
  if (status === 'InProgress' || detailedStatus === 'InProgress')
    return { status: 'initiated', kind: 'known' };
  return { status: 'initiated', kind: 'unrecognised' };
}

const order = z.looseObject({
  orderId: z.string().min(1),
  amount: z.unknown(),
  currency: z.unknown(),
  status: z.string().nullish(),
  detailedStatus: z.string().nullish(),
  merchantReferenceId: z.string().nullish(),
  totalRefundedAmount: z.number().nullish(),
  createdDate: z.string().nullish(),
});
type GeideaOrder = z.infer<typeof order>;

const ordersResponse = z.looseObject({
  orders: z.array(order).nullish(),
  responseCode: z.string().nullish(),
});

const sessionResponse = z.looseObject({
  session: z.looseObject({ id: z.string().min(1) }).nullish(),
  responseCode: z.string().nullish(),
});

const refundResponse = z.looseObject({ responseCode: z.string().nullish() });

/** ASSUMPTION: the callback body's names; the docs show it only as screenshots. */
const callbackBody = z.looseObject({
  order: z.looseObject({
    orderId: z.string().min(1),
    amount: z.unknown(),
    currency: z.unknown(),
    status: z.string().min(1),
    detailedStatus: z.string().nullish(),
    merchantReferenceId: z.string().uuid(),
  }),
  signature: z.string().min(1),
  timeStamp: z.string().min(1),
});

export class GeideaPaymentProvider implements PaymentProvider {
  readonly name = 'geidea';
  private readonly logger = new Logger(GeideaPaymentProvider.name);

  constructor(
    private readonly config: GeideaProviderConfig,
    private readonly http: GeideaFetch = (url, init) => fetch(url, init),
    private readonly now: () => Date = () => new Date(),
    private readonly pause: (ms: number) => Promise<void> = (ms) =>
      new Promise((resolve) => setTimeout(resolve, ms)),
  ) {}

  async createIntent(request: CreatePaymentIntent): Promise<PaymentIntent> {
    const amount = request.amount.toSarDecimal();
    const timestamp = geideaTimestamp(this.now());
    const sent = {
      amount: Number(amount),
      currency: 'SAR',
      timestamp,
      merchantReferenceId: request.paymentId,
      signature: signSessionRequest(this.config.apiPassword, {
        publicKey: this.config.publicKey,
        amount,
        currency: 'SAR',
        merchantReferenceId: request.paymentId,
        timestamp,
      }),
      paymentOperation: 'Pay',
      language: request.lang,
      callbackUrl: request.callbackUrl,
      returnUrl: request.returnUrl,
      // The hosted page in our colours, for the website and the app's webview alike.
      appearance: {
        merchant: {
          name: MERCHANT_NAME,
          ...(this.config.logoUrl ? { logoUrl: this.config.logoUrl } : {}),
        },
        styles: { headerColor: HEADER_COLOR },
      },
    };
    const diagnostics =
      this.config.sessionDiagnostics === true
        ? {
            sentFields: Object.keys(sent),
            sentTimestamp: sent.timestamp,
            sentCallbackUrl: sent.callbackUrl,
            sentReturnUrl: sent.returnUrl,
            sentCurrency: sent.currency,
            sentAmount: sent.amount,
          }
        : {};
    const body = await this.call(
      'session',
      'POST',
      '/payment-intent/api/v2/direct/session',
      sent,
      diagnostics,
    );
    const parsed = sessionResponse.safeParse(body);
    if (
      !parsed.success ||
      parsed.data.responseCode !== SUCCESS_CODE ||
      !parsed.data.session
    ) {
      this.fail(
        'session',
        request.paymentId,
        'unexpected response',
        body,
        diagnostics,
      );
    }
    const page = new URL('/hpp/checkout/', this.config.hppBaseUrl).href;
    return {
      providerRef: request.paymentId,
      redirectUrl: `${page}?${parsed.data.session.id}`,
    };
  }

  async getStatus(
    reference: { providerRef: string } | { merchantReferenceId: string },
  ): Promise<ProviderStatus | null> {
    const paymentId =
      'providerRef' in reference
        ? reference.providerRef
        : reference.merchantReferenceId;
    const orders = await this.ordersOf(paymentId);
    // No Geidea order yet: the session may exist, but nothing was paid. Null keeps PR 1's
    // timeout recovery able to open a session (DECISIONS.md, PAY-API-1 #77).
    if (orders.length === 0) return null;
    const read = orders.map((candidate) => ({
      candidate,
      amount: this.amountOf(paymentId, candidate),
      mapped: mapGeideaStatus(candidate.status, candidate.detailedStatus),
    }));
    const paid = read.filter(({ mapped }) => mapped.status === 'captured');
    if (paid.length > 1) {
      this.logger.error(
        { paymentId, paidOrders: paid.length },
        'Geidea reports more than one paid order for one attempt',
      );
    }
    const chosen = paid[0] ?? this.latest(read);
    if (chosen.mapped.kind === 'partial-refund') {
      this.logger.error(
        { paymentId },
        'Geidea reports a partial refund made outside JAZLA',
      );
    } else if (chosen.mapped.kind === 'unrecognised') {
      this.logger.warn(
        {
          paymentId,
          geideaStatus: chosen.candidate.status ?? null,
          geideaDetailedStatus: chosen.candidate.detailedStatus ?? null,
        },
        'Unrecognised Geidea order status',
      );
    }
    return {
      providerRef: paymentId,
      status: chosen.mapped.status,
      amount: chosen.amount,
      redirectUrl: null,
    };
  }

  /**
   * No refund key exists in Geidea's API: query first and skip a refund its cumulative
   * total already holds (`refundedBefore` + `amount`), then rely on its cumulative cap.
   * Geidea takes several partial refunds per payment.
   */
  async refund(
    paymentId: string,
    providerRef: string,
    amount: Money,
    refundedBefore: Money = Money.zero(),
  ): Promise<ProviderRefund> {
    const orders = await this.ordersOf(providerRef);
    const paid = orders.filter(
      (candidate) =>
        candidate.status === 'Success' &&
        candidate.detailedStatus != null &&
        REFUNDABLE.has(candidate.detailedStatus) &&
        !this.amountOf(paymentId, candidate).isLessThan(amount),
    );
    const target = paid[0];
    if (target === undefined) {
      this.logger.error({ paymentId }, 'Geidea refund found no paid order');
      throw paymentProviderUnavailable();
    }
    const refunded = moneyFromGeidea(target.totalRefundedAmount ?? 0, 'SAR');
    if (!refunded.isLessThan(refundedBefore.add(amount))) {
      return { providerRef: target.orderId, status: 'refunded' };
    }
    const refundAmount = amount.toSarDecimal();
    const timestamp = geideaTimestamp(this.now());
    const body = await this.call(
      'refund',
      'POST',
      '/pgw/api/v2/direct/refund',
      {
        orderId: target.orderId,
        callbackUrl: this.config.callbackUrl,
        refundAmount: Number(refundAmount),
        timestamp,
        signature: signRefund(this.config.apiPassword, {
          timestamp,
          publicKey: this.config.publicKey,
          refundAmount,
          orderId: target.orderId,
        }),
      },
    );
    const parsed = refundResponse.safeParse(body);
    if (!parsed.success || parsed.data.responseCode !== SUCCESS_CODE) {
      this.fail('refund', paymentId, 'unexpected response', body);
    }
    return { providerRef: target.orderId, status: 'refunded' };
  }

  verifyWebhook(_headers: PaymentWebhookHeaders, rawBody: Buffer): boolean {
    try {
      const body = callbackBody.parse(JSON.parse(rawBody.toString('utf8')));
      const expected = Buffer.from(
        signCallback(this.config.apiPassword, {
          publicKey: this.config.publicKey,
          amount: moneyFromGeidea(
            body.order.amount,
            body.order.currency,
          ).toSarDecimal(),
          currency: 'SAR',
          orderId: body.order.orderId,
          status: body.order.status,
          merchantReferenceId: body.order.merchantReferenceId,
          timestamp: body.timeStamp,
        }),
        'base64',
      );
      const given = Buffer.from(body.signature, 'base64');
      return (
        given.length === expected.length && timingSafeEqual(given, expected)
      );
    } catch {
      return false;
    }
  }

  parseWebhook(rawBody: Buffer): PaymentWebhookEvent {
    try {
      const { order: event } = callbackBody.parse(
        JSON.parse(rawBody.toString('utf8')),
      );
      return {
        // ASSUMPTION: one callback per Geidea order and outcome; the orderId is otherwise informational.
        eventId: `${event.orderId}:${event.status}:${event.detailedStatus ?? ''}`,
        providerRef: event.merchantReferenceId,
        merchantReferenceId: event.merchantReferenceId,
        status: mapGeideaStatus(event.status, event.detailedStatus).status,
        amount: moneyFromGeidea(event.amount, event.currency),
      };
    } catch {
      throw paymentProviderUnavailable();
    }
  }

  private async ordersOf(paymentId: string): Promise<GeideaOrder[]> {
    const body = await this.call(
      'status',
      'GET',
      `/pgw/api/v1/direct/order?MerchantReferenceId=${encodeURIComponent(paymentId)}`,
    );
    const parsed = ordersResponse.safeParse(body);
    if (!parsed.success || parsed.data.responseCode !== SUCCESS_CODE) {
      this.fail('status', paymentId, 'unexpected response', body);
    }
    return (parsed.data.orders ?? []).filter(
      (candidate) => candidate.merchantReferenceId === paymentId,
    );
  }

  private amountOf(paymentId: string, candidate: GeideaOrder): Money {
    try {
      return moneyFromGeidea(candidate.amount, candidate.currency);
    } catch {
      this.logger.error(
        { paymentId },
        'Geidea order amount or currency is not exact SAR',
      );
      throw paymentProviderUnavailable();
    }
  }

  private latest<T extends { candidate: GeideaOrder }>(read: readonly T[]): T {
    return read.reduce((latest, current) =>
      (current.candidate.createdDate ?? '') >=
      (latest.candidate.createdDate ?? '')
        ? current
        : latest,
    );
  }

  /** Only transient status GET failures get a second attempt; any failure is ambiguous (SERVICE_UNAVAILABLE) for the caller. */
  private async call(
    operation: 'session' | 'status' | 'refund',
    method: 'GET' | 'POST',
    path: string,
    body?: Record<string, unknown>,
    diagnostics: Record<string, unknown> = {},
  ): Promise<unknown> {
    const credentials = Buffer.from(
      `${this.config.publicKey}:${this.config.apiPassword}`,
    ).toString('base64');
    for (let attempt = 0; ; attempt++) {
      const eligible =
        operation === 'status' && method === 'GET' && attempt === 0;
      const signal = AbortSignal.timeout(GEIDEA_TIMEOUT_MS);
      let response: Response;
      try {
        response = await this.http(new URL(path, this.config.baseUrl).href, {
          method,
          headers: {
            accept: 'application/json',
            authorization: `Basic ${credentials}`,
            ...(body === undefined
              ? {}
              : { 'content-type': 'application/json' }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
          redirect: 'error',
          signal,
        });
      } catch (error) {
        const retry =
          eligible &&
          !signal.aborted &&
          !(error instanceof Error && error.name === 'TimeoutError');
        this.logger.warn(
          {
            operation,
            retry,
            reason: error instanceof Error ? error.name : 'unknown',
          },
          'Geidea call failed',
        );
        if (retry) {
          await this.pause(300);
          continue;
        }
        throw paymentProviderUnavailable();
      }
      let parsed: unknown;
      try {
        parsed = await response.json();
      } catch {
        parsed = null;
      }
      if (!response.ok) {
        const retry = eligible && [502, 503, 504].includes(response.status);
        this.logger.warn(
          {
            operation,
            httpStatus: response.status,
            retry,
            ...this.codesOf(parsed),
            ...diagnostics,
          },
          'Geidea refused the call',
        );
        if (retry) {
          await this.pause(300);
          continue;
        }
        throw paymentProviderUnavailable();
      }
      return parsed;
    }
  }

  private fail(
    operation: 'session' | 'status' | 'refund',
    paymentId: string,
    reason: string,
    body: unknown,
    diagnostics: Record<string, unknown> = {},
  ): never {
    this.logger.warn(
      { operation, paymentId, reason, ...this.codesOf(body), ...diagnostics },
      'Geidea call failed',
    );
    throw paymentProviderUnavailable();
  }

  /**
   * Only Geidea's response codes and its own messages are logged (capped): never our
   * request body, the signature, credentials or card data.
   */
  private codesOf(body: unknown) {
    const message = z
      .string()
      .nullish()
      .transform((text) => (text == null ? null : text.slice(0, 300)));
    const codes = z
      .looseObject({
        responseCode: z.string().nullish(),
        detailedResponseCode: z.string().nullish(),
        responseMessage: message,
        detailedResponseMessage: message,
      })
      .safeParse(body);
    return codes.success
      ? {
          responseCode: codes.data.responseCode ?? null,
          detailedResponseCode: codes.data.detailedResponseCode ?? null,
          responseMessage: codes.data.responseMessage ?? null,
          detailedResponseMessage: codes.data.detailedResponseMessage ?? null,
        }
      : {};
  }
}
