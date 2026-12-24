import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { acceptOccasionQuote } from './accept-occasion-quote';
import { cancelOccasionRequest } from './cancel-occasion-request';
import { DEFAULT_OCCASION_SETTINGS } from './default-occasion-settings.constants';
import { InMemoryOccasionRequests } from './fakes/in-memory-occasion-requests.fake';
import { isQuoteExpired } from './is-quote-expired';
import type { NewOccasionRequestLine } from './new-occasion-request-line.type';
import type { OccasionRequest } from './occasion-request.type';
import {
  allowedOccasionActions,
  assertOccasionAction,
} from './occasion-request.state-machine';
import { openOccasionRequest } from './open-occasion-request';
import { quoteOccasionRequest } from './quote-occasion-request';
import { rejectOccasionRequest } from './reject-occasion-request';
import { requestOccasionChange } from './request-occasion-change';

const NOW = new Date('2027-01-04T09:00:00.000Z');
const EXPIRES = new Date('2027-01-06T09:00:00.000Z');
const ADMIN = 'admin-1';

const line = (quantity: number, unit: number): NewOccasionRequestLine => ({
  productId: 'p',
  sizeId: 's',
  quantity,
  cuttingStyleId: null,
  packaging: null,
  exclusionItemIds: [],
  cookDishId: null,
  estimateUnit: Money.of(unit),
  unit: Money.of(unit),
  cookExtraPerUnit: Money.zero(),
  names: {
    name: { ar: 'حري', en: 'Harri' },
    imageUrl: null,
    size: { id: 's', approxWeightGrams: 25000, tag: null },
    cutting: null,
    exclusions: [],
    cookDish: null,
  },
});

async function open(
  quantity: number,
  unit: number,
  delivery = 2_500,
): Promise<OccasionRequest> {
  const repository = new InMemoryOccasionRequests();
  return repository.create(
    openOccasionRequest(
      {
        userId: 'customer-1',
        typeId: repository.types[0]?.id ?? '',
        hostName: 'أبو خالد',
        guestCount: 60,
        eventDate: '2027-01-14',
        window: { start: '12:00', end: '14:00' },
        fulfilment: 'delivery',
        address: {
          label: 'البيت',
          city: 'الرياض',
          district: null,
          text: 'الرياض',
          latitude: 24.8,
          longitude: 46.6,
        },
        savedAddressId: 'address-1',
        locationNote: null,
        notes: null,
        lines: [line(quantity, unit)],
        delivery: Money.of(delivery),
      },
      DEFAULT_OCCASION_SETTINGS,
      NOW,
    ),
  );
}

const codeOf = (run: () => unknown): unknown => {
  try {
    run();
  } catch (error) {
    return error instanceof AppError ? [error.code, error.details] : error;
  }
  return null;
};

describe('openOccasionRequest', () => {
  it('quotes automatically under the thresholds (Ex A)', async () => {
    const request = await open(2, 150_000);
    expect(request).toMatchObject({
      number: 1001,
      status: 'quoted',
      estimate: Money.of(302_500),
      quoted: Money.of(302_500),
      quotedById: null,
      quoteExpiresAt: EXPIRES,
      depositPct: 30,
      reviewReason: null,
    });
    expect(request.events.map((e) => [e.kind, e.actorType])).toEqual([
      ['created', 'customer'],
      ['quoted', 'system'],
    ]);
  });

  it('waits for an admin over a threshold (Ex B)', async () => {
    const request = await open(8, 138_000, 0);
    expect(request).toMatchObject({
      status: 'needs_quote',
      estimate: Money.of(1_104_000),
      quoted: null,
      quoteExpiresAt: null,
      depositPct: null,
      reviewReason: 'carcasses',
    });
    expect(request.events.map((e) => e.kind)).toEqual(['created']);
  });
});

describe('allowedOccasionActions', () => {
  it('lists what each audience can do now', async () => {
    const quoted = await open(2, 150_000);
    expect(allowedOccasionActions(quoted, 'customer', NOW)).toEqual([
      'accept',
      'request_change',
      'cancel',
    ]);
    expect(allowedOccasionActions(quoted, 'admin', NOW)).toEqual(['reject']);
    expect(allowedOccasionActions(quoted, 'customer', EXPIRES)).toEqual([
      'request_change',
      'cancel',
    ]);

    const accepted = acceptOccasionQuote(quoted, NOW).request;
    expect(allowedOccasionActions(accepted, 'customer', NOW)).toEqual([
      'pay_deposit',
      'pay_full',
      'cancel',
    ]);

    const queued = await open(8, 138_000);
    expect(allowedOccasionActions(queued, 'admin', NOW)).toEqual([
      'quote',
      'reject',
    ]);
    expect(allowedOccasionActions(queued, 'customer', NOW)).toEqual(['cancel']);

    // An order waiting for its first payment doesn't stop a cancel or a reject (§3).
    const withOrder = { ...accepted, orderId: 'order-1' };
    expect(allowedOccasionActions(withOrder, 'customer', NOW)).toEqual([
      'pay_deposit',
      'pay_full',
      'cancel',
    ]);
    expect(allowedOccasionActions(withOrder, 'admin', NOW)).toEqual(['reject']);
    const expired = { ...withOrder, status: 'expired' as const };
    // Its order was cancelled at expiry: it can still be changed or quoted again (§3, OCC-F1).
    expect(allowedOccasionActions(expired, 'customer', NOW)).toEqual([
      'request_change',
      'cancel',
    ]);
    expect(allowedOccasionActions(expired, 'admin', NOW)).toEqual([
      'quote',
      'reject',
    ]);
  });
});

describe('isQuoteExpired', () => {
  it('is due exactly at quoteExpiresAt, without an order', async () => {
    const quoted = await open(2, 150_000);
    expect(isQuoteExpired(quoted, new Date(EXPIRES.getTime() - 1))).toBe(false);
    expect(isQuoteExpired(quoted, EXPIRES)).toBe(true);
    expect(isQuoteExpired({ ...quoted, orderId: 'order-1' }, EXPIRES)).toBe(
      false,
    );
    expect(isQuoteExpired(await open(8, 138_000), EXPIRES)).toBe(false);
    expect(assertOccasionAction(quoted, 'expire', 'system', EXPIRES).to).toBe(
      'expired',
    );
  });
});

describe('transitions', () => {
  it('accepts before expiry and refuses at it, and on an expired request', async () => {
    const quoted = await open(2, 150_000);
    const { request, event } = acceptOccasionQuote(quoted, NOW);
    expect(request.status).toBe('accepted');
    expect(event).toMatchObject({
      kind: 'accepted',
      actorType: 'customer',
      actorId: 'customer-1',
    });

    expect(codeOf(() => acceptOccasionQuote(quoted, EXPIRES))).toEqual([
      ErrorCode.OCCASION_QUOTE_EXPIRED,
      undefined,
    ]);
    expect(
      codeOf(() => acceptOccasionQuote({ ...quoted, status: 'expired' }, NOW)),
    ).toEqual([ErrorCode.OCCASION_QUOTE_EXPIRED, undefined]);
    expect(codeOf(() => acceptOccasionQuote(request, NOW))).toEqual([
      ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
      { status: 'accepted', action: 'accept' },
    ]);
  });

  it('prices an admin quote (Ex B) and refuses it from a wrong status', async () => {
    const queued = await open(8, 138_000, 0);
    const quote = {
      carcassUnit: Money.of(118_000),
      services: Money.of(49_567),
      delivery: Money.of(5_000),
      note: 'شامل الذبح والتقطيع',
    };
    const { request, event } = quoteOccasionRequest(
      queued,
      quote,
      DEFAULT_OCCASION_SETTINGS,
      ADMIN,
      NOW,
    );
    expect(request).toMatchObject({
      status: 'quoted',
      quoted: Money.of(998_567),
      carcassUnit: Money.of(118_000),
      quotedById: ADMIN,
      quoteExpiresAt: EXPIRES,
      depositPct: 30,
      reviewReason: 'carcasses',
    });
    expect(
      request.lines.map((l) => [l.estimateUnit.halalas, l.unit.halalas]),
    ).toEqual([[138_000, 118_000]]);
    expect(event).toMatchObject({
      kind: 'quoted',
      actorType: 'admin',
      note: quote.note,
    });

    expect(
      codeOf(() =>
        quoteOccasionRequest(
          request,
          quote,
          DEFAULT_OCCASION_SETTINGS,
          ADMIN,
          NOW,
        ),
      ),
    ).toEqual([ErrorCode.QUOTE_NOT_ALLOWED, { status: 'quoted' }]);
  });

  it('goes back to the estimate on a change request', async () => {
    const queued = await open(8, 138_000, 2_500);
    const quoted = quoteOccasionRequest(
      queued,
      {
        carcassUnit: Money.of(118_000),
        services: Money.of(49_567),
        delivery: Money.of(5_000),
        note: null,
      },
      DEFAULT_OCCASION_SETTINGS,
      ADMIN,
      NOW,
    ).request;
    const { request, event } = requestOccasionChange(
      { ...quoted, status: 'expired' },
      'نبيها 3 بدل 2',
      NOW,
    );
    expect(request).toMatchObject({
      status: 'needs_quote',
      reviewReason: 'change_request',
      changeRequestNote: 'نبيها 3 بدل 2',
      quoted: null,
      carcassUnit: null,
      quotedAt: null,
      quotedById: null,
      quoteExpiresAt: null,
      depositPct: null,
      services: Money.zero(),
      delivery: Money.of(2_500),
    });
    expect(request.lines.map((l) => l.unit.halalas)).toEqual([138_000]);
    expect(event.kind).toBe('change_requested');
    // An expired request whose order was cancelled at expiry drops that order (OCC-F1).
    const changed = requestOccasionChange(
      { ...quoted, status: 'expired', orderId: 'order-1' },
      'x',
      NOW,
    ).request;
    expect(changed).toMatchObject({ status: 'needs_quote', orderId: null });
    expect(
      quoteOccasionRequest(
        { ...quoted, status: 'expired', orderId: 'order-1' },
        {
          carcassUnit: Money.of(118_000),
          services: Money.zero(),
          delivery: Money.zero(),
          note: null,
        },
        DEFAULT_OCCASION_SETTINGS,
        ADMIN,
        NOW,
      ).request,
    ).toMatchObject({ status: 'quoted', orderId: null });
    expect(codeOf(() => requestOccasionChange(queued, 'x', NOW))).toEqual([
      ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
      { status: 'needs_quote', action: 'request_change' },
    ]);
  });

  it('cancels and rejects only without an order', async () => {
    const quoted = await open(2, 150_000);
    expect(cancelOccasionRequest(quoted, null, NOW).request).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'customer',
    });
    const rejected = rejectOccasionRequest(
      quoted,
      'لا يتوفر العدد',
      ADMIN,
      NOW,
    );
    expect(rejected.request).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'admin',
      cancelReason: 'لا يتوفر العدد',
    });
    expect(rejected.event).toMatchObject({ kind: 'rejected', actorId: ADMIN });

    const paid = {
      ...quoted,
      status: 'deposit_paid' as const,
      orderId: 'order-1',
    };
    expect(codeOf(() => cancelOccasionRequest(paid, null, NOW))).toEqual([
      ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
      { status: 'deposit_paid', action: 'cancel' },
    ]);
    expect(
      codeOf(() => rejectOccasionRequest(rejected.request, 'x', ADMIN, NOW)),
    ).toEqual([
      ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
      { status: 'cancelled', action: 'reject' },
    ]);
  });
});

describe('with an order (#122)', () => {
  const cancellable = { orderCancellable: true, codBalance: false };
  it('lists the paid actions from the order’s context', async () => {
    const accepted = acceptOccasionQuote(await open(2, 150_000), NOW).request;
    const paid = {
      ...accepted,
      status: 'deposit_paid' as const,
      orderId: 'order-1',
    };
    expect(allowedOccasionActions(paid, 'customer', NOW)).toEqual([
      'pay_balance',
    ]);
    expect(
      allowedOccasionActions(paid, 'customer', NOW, {
        orderCancellable: true,
        codBalance: true,
      }),
    ).toEqual(['pay_balance', 'choose_cod_balance', 'cancel']);
    const scheduled = { ...paid, status: 'scheduled' as const };
    expect(
      allowedOccasionActions(scheduled, 'customer', NOW, cancellable),
    ).toEqual(['cancel']);
    expect(allowedOccasionActions(scheduled, 'customer', NOW)).toEqual([]);
  });

  it('cancels a paid request while its order can be cancelled', async () => {
    const quoted = await open(2, 150_000);
    const paid = {
      ...quoted,
      status: 'deposit_paid' as const,
      orderId: 'order-1',
    };
    expect(
      cancelOccasionRequest(paid, 'تغيّر الموعد', NOW, cancellable).request,
    ).toMatchObject({ status: 'cancelled', cancelledBy: 'customer' });
  });

  it('leaves the payment and order transitions to the system', async () => {
    const accepted = acceptOccasionQuote(await open(2, 150_000), NOW).request;
    expect(
      codeOf(() =>
        assertOccasionAction(
          { ...accepted, orderId: 'order-1' },
          'capture_deposit',
          'customer',
          NOW,
        ),
      ),
    ).toEqual([
      ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
      { status: 'accepted', action: 'capture_deposit' },
    ]);
  });
});

describe('InMemoryOccasionRequests', () => {
  it('expires once and lists the admin queue needs_quote first', async () => {
    const repository = new InMemoryOccasionRequests();
    const typeId = repository.types[0]?.id ?? '';
    const base = {
      userId: 'customer-1',
      typeId,
      hostName: 'x',
      guestCount: null,
      eventDate: '2027-01-14',
      window: { start: '12:00', end: '14:00' },
      fulfilment: 'pickup' as const,
      address: null,
      savedAddressId: null,
      locationNote: null,
      notes: null,
      delivery: Money.zero(),
    };
    const at = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);
    const quoted = await repository.create(
      openOccasionRequest(
        { ...base, lines: [line(1, 1_000)] },
        DEFAULT_OCCASION_SETTINGS,
        at(0),
      ),
    );
    const queued = await repository.create(
      openOccasionRequest(
        { ...base, lines: [line(9, 1_000)] },
        DEFAULT_OCCASION_SETTINGS,
        at(1),
      ),
    );
    const newest = await repository.create(
      openOccasionRequest(
        { ...base, lines: [line(2, 1_000)] },
        DEFAULT_OCCASION_SETTINGS,
        at(2),
      ),
    );

    const first = await repository.listForAdmin({}, { cursor: null, limit: 2 });
    expect(first.items.map((r) => r.id)).toEqual([queued.id, newest.id]);
    const second = await repository.listForAdmin(
      {},
      { cursor: first.nextCursor, limit: 2 },
    );
    expect(second.items.map((r) => r.id)).toEqual([quoted.id]);
    expect(second.nextCursor).toBeNull();

    expect(await repository.listDueForExpiry(EXPIRES, 100)).toEqual([
      quoted.id,
    ]);
    expect((await repository.expireIfDue(quoted.id, EXPIRES))?.status).toBe(
      'expired',
    );
    expect(await repository.expireIfDue(quoted.id, EXPIRES)).toBeNull();
    expect((await repository.countByStatus()).expired).toBe(1);
  });
});
