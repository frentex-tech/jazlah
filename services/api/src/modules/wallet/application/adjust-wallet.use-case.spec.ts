import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { WalletAdjustment } from '../domain/wallet-adjustment.type';
import {
  buildWalletUseCases,
  WALLET_CUSTOMER_ID,
} from './wallet-use-cases.fake';

const ADMIN_ID = '22222222-2222-4222-8222-222222222222';
const KEY = '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90';

function adjustment(
  type: WalletAdjustment['type'],
  halalas: number,
  customerId = WALLET_CUSTOMER_ID,
): WalletAdjustment {
  return {
    customerId,
    type,
    amount: Money.of(halalas),
    reason: 'تعويض عن تأخير',
  };
}

describe('AdjustWalletUseCase', () => {
  it('credits, records the reason and audits it', async () => {
    const { adjust, wallets, audit } = buildWalletUseCases();

    const balance = await adjust.execute(
      adjustment('credit', 5000),
      ADMIN_ID,
      KEY,
    );

    expect(balance.halalas).toBe(5000);
    expect(wallets.entries[0]).toMatchObject({
      kind: 'admin_credit',
      note: 'تعويض عن تأخير',
      referenceType: 'admin_adjustment',
      referenceId: `${ADMIN_ID}:${KEY}`,
    });
    expect(audit.rows).toEqual([
      {
        actorId: ADMIN_ID,
        action: 'wallet.wallet.adjusted',
        entity: 'customer',
        entityId: WALLET_CUSTOMER_ID,
        metadata: {
          type: 'credit',
          amountHalalas: 5000,
          reason: 'تعويض عن تأخير',
          transactionId: wallets.entries[0]?.id,
        },
      },
    ]);
  });

  it('debits as a negative entry', async () => {
    const { adjust, wallets } = buildWalletUseCases();
    await adjust.execute(adjustment('credit', 5000), ADMIN_ID, KEY);

    const balance = await adjust.execute(
      adjustment('debit', 2000),
      ADMIN_ID,
      '4d2f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    );

    expect(balance.halalas).toBe(3000);
    expect(wallets.entries[1]).toMatchObject({ kind: 'admin_debit' });
    expect(wallets.entries[1]?.amount.halalas).toBe(-2000);
  });

  it('answers a retry with the first balance and moves and audits nothing', async () => {
    const { adjust, wallets, audit } = buildWalletUseCases();
    await adjust.execute(adjustment('credit', 5000), ADMIN_ID, KEY);

    const again = await adjust.execute(
      adjustment('credit', 5000),
      ADMIN_ID,
      KEY,
    );

    expect(again.halalas).toBe(5000);
    expect(wallets.entries).toHaveLength(1);
    expect(audit.rows).toHaveLength(1);
  });

  it('refuses a debit beyond the balance with WALLET_INSUFFICIENT, auditing nothing', async () => {
    const { adjust, audit } = buildWalletUseCases();

    const error = await adjust
      .execute(adjustment('debit', 1), ADMIN_ID, KEY)
      .catch((e: unknown) => e);

    expect((error as AppError).code).toBe(ErrorCode.WALLET_INSUFFICIENT);
    expect((error as AppError).details).toEqual({ balanceHalalas: 0 });
    expect(audit.rows).toHaveLength(0);
  });

  it('refuses an unknown customer with NOT_FOUND', async () => {
    const { adjust, wallets } = buildWalletUseCases();

    const error = await adjust
      .execute(
        adjustment('credit', 5000, '99999999-9999-4999-8999-999999999999'),
        ADMIN_ID,
        KEY,
      )
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(ErrorCode.NOT_FOUND);
    expect(wallets.wallets).toHaveLength(0);
  });

  it('refuses an account that is not a customer’s with NOT_FOUND, moving nothing', async () => {
    const { adjust, wallets, customers } = buildWalletUseCases();
    customers.staff.add(WALLET_CUSTOMER_ID);

    const error = await adjust
      .execute(adjustment('credit', 5000), ADMIN_ID, KEY)
      .catch((e: unknown) => e);

    expect(error).toEqual(new AppError(ErrorCode.NOT_FOUND));
    expect(wallets.wallets).toHaveLength(0);
  });
});
