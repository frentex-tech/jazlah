import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { RedeemOrderPointsUseCase } from './redeem-order-points.use-case';

const USER = 'user-1';

function setup(balance = 1_000) {
  const ledger = new InMemoryPointsLedger();
  ledger.balances.set(USER, balance);
  return { ledger, useCase: new RedeemOrderPointsUseCase(ledger) };
}

describe('RedeemOrderPointsUseCase', () => {
  it('records the redeemed points against the order, once', async () => {
    const { ledger, useCase } = setup();
    await useCase.execute(USER, 'order-1', 600);
    await useCase.execute(USER, 'order-1', 600);
    expect(ledger.rows).toMatchObject([
      {
        type: 'redeem',
        points: -600,
        balanceAfterPoints: 400,
        orderId: 'order-1',
        expiresAt: null,
        idempotencyKey: 'redeem:order-1',
      },
    ]);
    expect(ledger.balances.get(USER)).toBe(400);
  });

  it('refuses more points than the balance', async () => {
    const { ledger, useCase } = setup(500);
    await expect(useCase.execute(USER, 'order-1', 501)).rejects.toMatchObject({
      code: ErrorCode.POINTS_INSUFFICIENT,
    });
    expect(ledger.rows).toEqual([]);
  });
});
