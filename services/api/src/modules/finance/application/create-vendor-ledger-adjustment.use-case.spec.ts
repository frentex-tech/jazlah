import { Money } from '@common/money/money';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { FinanceVendor } from '../domain/finance-vendor.type';
import { InMemoryVendorLedger } from '../domain/fakes/in-memory-vendor-ledger.fake';
import { CreateVendorLedgerAdjustmentUseCase } from './create-vendor-ledger-adjustment.use-case';

const fakeVendors = {
  byIds: (ids: readonly string[]) =>
    Promise.resolve(
      new Map<string, FinanceVendor>(
        ids
          .filter((id) => id === 'vendor-1')
          .map((id) => [id, { id } as FinanceVendor]),
      ),
    ),
};

function replaying() {
  const outcomes = new Map<string, unknown>();
  return {
    runOnce: async <T>(op: string, key: string, work: () => Promise<T>) => {
      const id = `${op}:${key}`;
      if (outcomes.has(id)) return outcomes.get(id) as T;
      const result = await work();
      outcomes.set(id, result);
      return result;
    },
  };
}

describe('CreateVendorLedgerAdjustmentUseCase (#749)', () => {
  it('appends a credit and debit adjustment, updates balance, audits, and is idempotent', async () => {
    const ledger = new InMemoryVendorLedger();
    const audit = new InMemoryAuditLog();
    const useCase = new CreateVendorLedgerAdjustmentUseCase(
      { run: (work) => work() },
      replaying(),
      fakeVendors,
      ledger,
      audit,
    );

    const credit = await useCase.execute({
      vendorId: 'vendor-1',
      type: 'credit',
      amount: Money.of(5_000),
      reason: 'Promo bonus',
      actorId: 'admin-1',
      idempotencyKey: '11111111-1111-4111-8111-111111111111',
    });
    expect(credit.kind).toBe('adjustment');
    expect(credit.net.halalas).toBe(5_000);
    expect((await ledger.balanceOf('vendor-1')).halalas).toBe(5_000);

    // Retry with same key and body returns same entry without duplicating
    const replay = await useCase.execute({
      vendorId: 'vendor-1',
      type: 'credit',
      amount: Money.of(5_000),
      reason: 'Promo bonus',
      actorId: 'admin-1',
      idempotencyKey: '11111111-1111-4111-8111-111111111111',
    });
    expect(replay.id).toBe(credit.id);
    expect((await ledger.balanceOf('vendor-1')).halalas).toBe(5_000);

    // Debit reduces balance
    const debit = await useCase.execute({
      vendorId: 'vendor-1',
      type: 'debit',
      amount: Money.of(2_000),
      reason: 'Packaging penalty',
      actorId: 'admin-1',
      idempotencyKey: '22222222-2222-4222-8222-222222222222',
    });
    expect(debit.net.halalas).toBe(-2_000);
    expect((await ledger.balanceOf('vendor-1')).halalas).toBe(3_000);
    expect(audit.rows).toHaveLength(2);
    expect(audit.rows[0]).toMatchObject({
      actorId: 'admin-1',
      action: 'finance.ledger.adjusted',
      entityId: 'vendor-1',
    });
  });

  it('rejects same idempotency key with a different body', async () => {
    const ledger = new InMemoryVendorLedger();
    const useCase = new CreateVendorLedgerAdjustmentUseCase(
      { run: (work) => work() },
      replaying(),
      fakeVendors,
      ledger,
      new InMemoryAuditLog(),
    );

    await useCase.execute({
      vendorId: 'vendor-1',
      type: 'credit',
      amount: Money.of(5_000),
      reason: 'Bonus',
      actorId: 'admin-1',
      idempotencyKey: '11111111-1111-4111-8111-111111111111',
    });

    await expect(
      useCase.execute({
        vendorId: 'vendor-1',
        type: 'debit',
        amount: Money.of(5_000),
        reason: 'Bonus',
        actorId: 'admin-1',
        idempotencyKey: '11111111-1111-4111-8111-111111111111',
      }),
    ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
  });
});
