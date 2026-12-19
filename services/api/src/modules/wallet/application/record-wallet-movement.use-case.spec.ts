import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { WalletMovement } from '../domain/wallet-movement.type';
import {
  buildWalletUseCases,
  WALLET_CUSTOMER_ID,
} from './wallet-use-cases.fake';

function movement(
  halalas: number,
  referenceId: string,
  kind: WalletMovement['kind'] = halalas > 0 ? 'order_refund' : 'order_payment',
): WalletMovement {
  return {
    userId: WALLET_CUSTOMER_ID,
    kind,
    amount: Money.of(halalas),
    referenceType: 'test',
    referenceId,
    orderId: null,
    actorId: null,
    note: null,
  };
}

describe('RecordWalletMovementUseCase', () => {
  it('makes the wallet on its first movement and adds to it', async () => {
    const { record, wallets } = buildWalletUseCases();

    const { entry, applied } = await record.execute(movement(5000, 'a'));

    expect(applied).toBe(true);
    expect(entry.amount.halalas).toBe(5000);
    expect(entry.balanceAfter.halalas).toBe(5000);
    expect((await wallets.balanceOf(WALLET_CUSTOMER_ID)).halalas).toBe(5000);
  });

  it('moves the balance once for the same cause, answering the first entry', async () => {
    const { record, wallets } = buildWalletUseCases();
    const first = await record.execute(movement(5000, 'a'));

    const again = await record.execute(movement(5000, 'a'));

    expect(again).toEqual({ entry: first.entry, applied: false });
    expect(wallets.entries).toHaveLength(1);
    expect((await wallets.balanceOf(WALLET_CUSTOMER_ID)).halalas).toBe(5000);
  });

  it('refuses to go below zero with WALLET_INSUFFICIENT and the balance, moving nothing', async () => {
    const { record, wallets } = buildWalletUseCases();
    await record.execute(movement(1000, 'a'));

    const error = await record
      .execute(movement(-1001, 'b'))
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(ErrorCode.WALLET_INSUFFICIENT);
    expect((error as AppError).details).toEqual({ balanceHalalas: 1000 });
    expect(wallets.entries).toHaveLength(1);
  });

  it('takes the whole balance to exactly zero', async () => {
    const { record } = buildWalletUseCases();
    await record.execute(movement(1000, 'a'));

    const { entry } = await record.execute(movement(-1000, 'b'));

    expect(entry.balanceAfter.halalas).toBe(0);
  });

  it('never overdraws under debits at once: each sees the one before it', async () => {
    const { record, wallets } = buildWalletUseCases();
    await record.execute(movement(10000, 'credit'));

    const results = await Promise.allSettled(
      [1, 2, 3, 4, 5].map((n) => record.execute(movement(-3000, `debit-${n}`))),
    );

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(2);
    expect((await wallets.balanceOf(WALLET_CUSTOMER_ID)).halalas).toBe(1000);
  });

  it('keeps the balance equal to the sum of its entries', async () => {
    const { record, wallets } = buildWalletUseCases();
    for (const [n, halalas] of [5000, -1200, 300, -4100, 999].entries()) {
      await record.execute(movement(halalas, `m-${n}`));
    }

    const sum = Money.sum(wallets.entries.map((entry) => entry.amount));

    expect((await wallets.balanceOf(WALLET_CUSTOMER_ID)).halalas).toBe(
      sum.halalas,
    );
    expect(sum.halalas).toBe(999);
  });

  it('treats a zero amount as a programming error', () => {
    const { record } = buildWalletUseCases();

    expect(() => record.execute(movement(0, 'a'))).toThrow(RangeError);
  });
});
