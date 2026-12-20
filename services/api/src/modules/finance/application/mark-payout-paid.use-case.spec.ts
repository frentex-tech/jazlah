import { Money } from '@common/money/money';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  orderSale,
} from './finance-use-cases.fake';

const ADMIN_ID = '66666666-6666-4666-8666-666666666666';

async function scheduled() {
  const kit = buildFinanceUseCases();
  kit.staff.names.set(ADMIN_ID, 'Finance Admin');
  kit.orders.sales.set('a', orderSale({ orderId: 'a' }));
  await kit.accrue.execute('a');
  kit.clock.set(new Date('2026-12-20T09:00:00.000Z'));
  await kit.schedule.execute();
  return kit;
}

const transfer = {
  transferRef: 'TRX-1',
  paidAt: new Date('2026-12-20T08:00:00.000Z'),
  paidById: ADMIN_ID,
};

describe('MarkPayoutPaidUseCase', () => {
  it('records the transfer and takes the amount from the balance, audited', async () => {
    const kit = await scheduled();

    const paid = await kit.markPaid.execute('payout-1', transfer);

    expect(paid).toMatchObject({
      status: 'paid',
      transferRef: 'TRX-1',
      vendorName: { en: 'Butcher' },
      ibanLast4: '1234',
      paidBy: { id: ADMIN_ID, name: 'Finance Admin' },
    });
    expect(kit.ledger.entries[1]).toMatchObject({
      kind: 'payout',
      reference: 'P-0001',
      referenceType: 'payout',
      referenceId: 'payout-1',
    });
    expect(kit.ledger.entries[1]?.net.halalas).toBe(-56320);
    expect((await kit.ledger.balanceOf(FINANCE_VENDOR_ID)).halalas).toBe(0);
    expect(kit.audit.rows).toEqual([
      expect.objectContaining({
        action: 'finance.payout.paid',
        entityId: 'payout-1',
        entityLabel: 'P-0001',
      }),
    ]);
  });

  it('settles the entries the payout was made of, not later ones', async () => {
    const kit = await scheduled();
    kit.ledger.now = new Date('2026-12-20T10:00:00.000Z');
    kit.orders.sales.set('b', orderSale({ orderId: 'b' }));
    await kit.accrue.execute('b');
    await kit.markPaid.execute('payout-1', transfer);

    const entries = await kit.read.execute({
      vendorId: FINANCE_VENDOR_ID,
      from: null,
      to: null,
    });

    expect(entries.map((entry) => [entry.orderId, entry.settled])).toEqual([
      ['a', true],
      ['b', false],
      [null, true],
    ]);
  });

  it('refuses a payout already paid with PAYOUT_NOT_PAYABLE, recording nothing more', async () => {
    const kit = await scheduled();
    await kit.markPaid.execute('payout-1', transfer);

    const error = await kit.markPaid
      .execute('payout-1', transfer)
      .catch((e: unknown) => e);

    expect((error as AppError).code).toBe(ErrorCode.PAYOUT_NOT_PAYABLE);
    expect((error as AppError).details).toEqual({ status: 'paid' });
    expect(kit.ledger.entries).toHaveLength(2);
  });

  it('refuses a held payout and an unknown one', async () => {
    const kit = await scheduled();
    await kit.payouts.syncHolds([FINANCE_VENDOR_ID]);

    const held = await kit.markPaid
      .execute('payout-1', transfer)
      .catch((e: unknown) => e);
    const unknown = await kit.markPaid
      .execute('nope', transfer)
      .catch((e: unknown) => e);

    expect((held as AppError).details).toEqual({ status: 'on_hold' });
    expect((unknown as AppError).code).toBe(ErrorCode.NOT_FOUND);
  });

  it('refuses a transfer in the future', async () => {
    const kit = await scheduled();

    const error = await kit.markPaid
      .execute('payout-1', {
        ...transfer,
        paidAt: new Date('2026-12-21T00:00:00.000Z'),
      })
      .catch((e: unknown) => e);

    expect((error as AppError).code).toBe(ErrorCode.VALIDATION_FAILED);
    expect(kit.payouts.rows[0]?.status).toBe('scheduled');
  });

  it('pays what the balance still covers after a refund, audited as capped (QA M-6)', async () => {
    const kit = await scheduled();
    kit.ledger.now = new Date('2026-12-20T10:00:00.000Z');
    await kit.reverse.execute({
      id: 'outbox-r',
      refundId: 'r',
      orderId: 'a',
      amount: Money.of(11500),
      reason: 'Missing item',
    });
    const balance = await kit.ledger.balanceOf(FINANCE_VENDOR_ID);

    const paid = await kit.markPaid.execute('payout-1', transfer);

    expect(paid.amount.halalas).toBe(balance.halalas);
    expect((await kit.ledger.balanceOf(FINANCE_VENDOR_ID)).halalas).toBe(0);
    expect(kit.audit.rows).toContainEqual(
      expect.objectContaining({
        actorId: ADMIN_ID,
        action: 'finance.payout.capped',
        before: { amountHalalas: '56320' },
        after: { amountHalalas: String(balance.halalas) },
      }),
    );
  });

  it('refuses a payout the balance no longer covers at all, changing nothing', async () => {
    const kit = await scheduled();
    await kit.reverse.execute({
      id: 'outbox-r',
      refundId: 'r',
      orderId: 'a',
      amount: Money.of(73600),
      reason: 'Missing item',
    });
    const entries = kit.ledger.entries.length;

    const error = await kit.markPaid
      .execute('payout-1', transfer)
      .catch((e: unknown) => e);

    expect((error as AppError).code).toBe(ErrorCode.PAYOUT_NOT_PAYABLE);
    expect((error as AppError).details).toEqual({
      status: 'scheduled',
      reason: 'balance',
    });
    expect(kit.payouts.rows).toHaveLength(1);
    expect(kit.ledger.entries).toHaveLength(entries);
  });
});
