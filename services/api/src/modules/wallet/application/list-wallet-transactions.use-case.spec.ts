import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import {
  buildWalletUseCases,
  WALLET_CUSTOMER_ID,
} from './wallet-use-cases.fake';

describe('ListWalletTransactionsUseCase', () => {
  it('pages the movements newest first', async () => {
    const { list, record } = buildWalletUseCases();
    for (const n of [1, 2, 3]) {
      await record.execute({
        userId: WALLET_CUSTOMER_ID,
        kind: 'order_refund',
        amount: Money.of(n),
        referenceType: 'test',
        referenceId: `r-${n}`,
        orderId: null,
        actorId: null,
        note: null,
      });
    }

    const first = await list.execute(WALLET_CUSTOMER_ID, {
      cursor: null,
      limit: 2,
    });

    expect(first.items.map((entry) => entry.amount.halalas)).toEqual([3, 2]);
    expect(first.nextCursor).not.toBeNull();
  });

  it('answers an empty page before the first movement', async () => {
    const { list } = buildWalletUseCases();

    const page = await list.execute(WALLET_CUSTOMER_ID, {
      cursor: null,
      limit: 20,
    });

    expect(page).toEqual({ items: [], nextCursor: null });
  });

  it('refuses an unknown account with NOT_FOUND', async () => {
    const { list } = buildWalletUseCases();

    await expect(
      list.execute('unknown', { cursor: null, limit: 20 }),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
  });
});
