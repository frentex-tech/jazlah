import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { InMemoryCustomerLookup } from '../domain/fakes/in-memory-customer-lookup.fake';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { AdjustPointsUseCase } from './adjust-points.use-case';

const NOW = new Date('2026-12-18T10:00:00Z');

function setup() {
  const ledger = new InMemoryPointsLedger(() => NOW);
  const audit = new InMemoryAuditLog();
  const useCase = new AdjustPointsUseCase(
    ledger,
    new InMemoryLoyaltySettings(),
    new InMemoryCustomerLookup(['u1']),
    { run: (work) => work() },
    audit,
    new FixedClock(NOW),
  );
  return { ledger, audit, useCase };
}

const credit = {
  actorId: 'admin-1',
  userId: 'u1',
  idempotencyKey: 'k1',
  type: 'credit',
  points: 200,
  reason: 'تعويض عن تأخير',
} as const;

describe('AdjustPointsUseCase', () => {
  it('credits under the lock, expiring as earned points, and audits it', async () => {
    const { ledger, audit, useCase } = setup();
    const view = await useCase.execute(credit);
    expect(view.balance.balancePoints).toBe(200);
    expect(ledger.locks).toBe(1);
    expect(ledger.rows).toMatchObject([
      {
        type: 'admin_credit',
        points: 200,
        note: 'تعويض عن تأخير',
        expiresAt: new Date('2027-12-17T21:00:00Z'),
        idempotencyKey: 'admin:k1',
      },
    ]);
    expect(audit.rows).toMatchObject([
      {
        actorId: 'admin-1',
        action: 'loyalty.points.adjusted',
        metadata: { userId: 'u1', points: 200 },
      },
    ]);
  });

  it('moves nothing on a retry with the same key', async () => {
    const { ledger, useCase } = setup();
    await useCase.execute(credit);
    const view = await useCase.execute(credit);
    expect(ledger.rows).toHaveLength(1);
    expect(view.balance.balancePoints).toBe(200);
  });

  it('refuses the same key with another amount or reason (IDEMPOTENCY_KEY_REUSED), moving nothing', async () => {
    const { ledger, useCase } = setup();
    await useCase.execute(credit);
    await expect(
      useCase.execute({ ...credit, points: 999 }),
    ).rejects.toMatchObject({ code: ErrorCode.IDEMPOTENCY_KEY_REUSED });
    await expect(
      useCase.execute({ ...credit, reason: 'سبب آخر' }),
    ).rejects.toMatchObject({ code: ErrorCode.IDEMPOTENCY_KEY_REUSED });
    expect(ledger.rows).toHaveLength(1);
  });

  it('debits, without an expiry', async () => {
    const { ledger, useCase } = setup();
    await useCase.execute(credit);
    await useCase.execute({
      ...credit,
      idempotencyKey: 'k2',
      type: 'debit',
      points: 50,
    });
    expect(ledger.rows[1]).toMatchObject({
      type: 'admin_debit',
      points: -50,
      balanceAfterPoints: 150,
      expiresAt: null,
    });
  });

  it('refuses a debit beyond the balance and writes nothing', async () => {
    const { ledger, audit, useCase } = setup();
    await expect(
      useCase.execute({ ...credit, type: 'debit' }),
    ).rejects.toMatchObject({
      code: ErrorCode.POINTS_INSUFFICIENT,
      details: { balancePoints: 0 },
    });
    expect(ledger.rows).toEqual([]);
    expect(audit.rows).toEqual([]);
  });

  it('refuses an unknown customer', async () => {
    await expect(
      setup().useCase.execute({ ...credit, userId: 'u2' }),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
  });
});
