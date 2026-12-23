import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { QuoteOccasionUseCase } from './quote-occasion.use-case';

const QUOTE = {
  carcassUnit: Money.of(118_000),
  services: Money.of(49_567),
  delivery: Money.of(5_000),
  note: 'شامل الذبح والتقطيع',
};

function setup() {
  const kit = adminOccasionTestKit();
  const useCase = new QuoteOccasionUseCase(
    kit.requests,
    kit.settings,
    kit.notices,
    kit.pickupPoints,
    kit.names,
    kit.customers,
    kit.transactions,
    kit.audit,
    kit.outbox,
    kit.clock,
  );
  return { kit, useCase };
}

async function codeOf(work: Promise<unknown>): Promise<unknown> {
  try {
    await work;
  } catch (error) {
    return error instanceof AppError ? error.code : error;
  }
  return null;
}

it('prices a request waiting for a quote (contract Ex B), audited and notified, under its lock', async () => {
  const { kit, useCase } = setup();
  const request = await kit.open(8);
  kit.clock.set(new Date('2027-01-04T11:00:00.000Z'));
  const view = await useCase.execute('admin-1', request.id, QUOTE);
  expect(view.request).toMatchObject({
    status: 'quoted',
    quoted: Money.of(998_567),
    carcassUnit: Money.of(118_000),
    quotedById: 'admin-1',
    quoteExpiresAt: new Date('2027-01-06T11:00:00.000Z'),
    depositPct: 30,
  });
  expect(view.request.lines[0]?.unit).toEqual(Money.of(118_000));
  expect(view.request.lines[0]?.estimateUnit).toEqual(Money.of(150_000));
  expect(view.customer).toEqual({
    id: 'customer-1',
    name: 'خالد',
    phone: '+966500000001',
  });
  expect(view.actorNames.get('admin-1')).toBe('سارة');
  expect(kit.requests.locks).toEqual([request.id]);
  expect(kit.outbox.facts).toEqual([
    {
      key: `occasion-quoted:${request.id}:2027-01-04T11:00:00.000Z`,
      topic: 'notifications.transactional',
      payload: {
        userId: 'customer-1',
        occasionRequestId: request.id,
        kind: 'occasion_quoted',
        number: 'OC-1001',
        expiresAt: '2027-01-06T11:00:00.000Z',
      },
    },
  ]);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      actorId: 'admin-1',
      action: 'occasions.request.quoted',
      entity: 'occasion_request',
      entityId: request.id,
      entityLabel: 'OC-1001',
      metadata: expect.objectContaining({
        from: 'needs_quote',
        quotedHalalas: 998_567,
      }) as unknown,
    }),
  ]);
});

it('refuses a request already quoted with QUOTE_NOT_ALLOWED, and an unknown one with NOT_FOUND', async () => {
  const { kit, useCase } = setup();
  const request = await kit.open(2);
  expect(await codeOf(useCase.execute('admin-1', request.id, QUOTE))).toBe(
    ErrorCode.QUOTE_NOT_ALLOWED,
  );
  expect(await codeOf(useCase.execute('admin-1', 'none', QUOTE))).toBe(
    ErrorCode.NOT_FOUND,
  );
  expect(kit.outbox.facts).toEqual([]);
  expect(kit.audit.rows).toEqual([]);
});

it('expires a quote that ran out before quoting it again', async () => {
  const { kit, useCase } = setup();
  const request = await kit.open(2);
  kit.clock.set(new Date('2027-01-06T09:00:00.000Z'));
  const view = await useCase.execute('admin-1', request.id, QUOTE);
  expect(view.request.status).toBe('quoted');
  expect(view.request.events.map((e) => e.kind)).toEqual([
    'created',
    'quoted',
    'expired',
    'quoted',
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'occasion_expired', requestId: request.id },
  ]);
});
