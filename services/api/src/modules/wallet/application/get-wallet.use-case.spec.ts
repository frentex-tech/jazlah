import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import {
  buildWalletUseCases,
  WALLET_CUSTOMER_ID,
} from './wallet-use-cases.fake';

describe('GetWalletUseCase', () => {
  it('answers zero before the first movement', async () => {
    const { get } = buildWalletUseCases();

    expect((await get.execute(WALLET_CUSTOMER_ID)).halalas).toBe(0);
  });

  it('answers the balance', async () => {
    const { get, record } = buildWalletUseCases();
    await record.execute({
      userId: WALLET_CUSTOMER_ID,
      kind: 'order_refund',
      amount: Money.of(1),
      referenceType: 'test',
      referenceId: 'a',
      orderId: null,
      actorId: null,
      note: null,
    });

    expect((await get.execute(WALLET_CUSTOMER_ID)).halalas).toBe(1);
  });

  it('refuses an unknown account with NOT_FOUND', async () => {
    const { get } = buildWalletUseCases();

    await expect(get.execute('unknown')).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
    await expect(get.execute('unknown')).rejects.toBeInstanceOf(AppError);
  });
});
