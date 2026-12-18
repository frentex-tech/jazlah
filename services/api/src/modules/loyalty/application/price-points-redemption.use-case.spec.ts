import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { DEFAULT_LOYALTY_SETTINGS } from '../domain/default-loyalty-settings.constants';
import { FixedLoyaltyFeature } from '../domain/fakes/fixed-loyalty-feature.fake';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { PricePointsRedemptionUseCase } from './price-points-redemption.use-case';

const USER = 'user-1';
const ITEMS = Money.of(194_000);

function setup(balance = 2_000, enabled = true, halalasPerPoint = 1) {
  const ledger = new InMemoryPointsLedger();
  ledger.balances.set(USER, balance);
  const useCase = new PricePointsRedemptionUseCase(
    ledger,
    new InMemoryLoyaltySettings({
      ...DEFAULT_LOYALTY_SETTINGS,
      halalasPerPoint,
    }),
    new FixedLoyaltyFeature(enabled),
  );
  return { ledger, useCase };
}

describe('PricePointsRedemptionUseCase', () => {
  it('prices the points at the rate, under the account lock, and moves nothing', async () => {
    const { ledger, useCase } = setup(2_000, true, 5);
    await expect(useCase.execute(USER, 1_000, ITEMS)).resolves.toEqual(
      Money.of(5_000),
    );
    expect(ledger.locks).toBe(1);
    expect(ledger.rows).toEqual([]);
  });

  it('refuses while the loyalty flag is off', async () => {
    const { ledger, useCase } = setup(2_000, false);
    await expect(useCase.execute(USER, 1_000, ITEMS)).rejects.toMatchObject({
      code: ErrorCode.FEATURE_DISABLED,
      details: { feature: 'loyalty' },
    });
    expect(ledger.locks).toBe(0);
  });

  it('refuses fewer points than the minimum', async () => {
    const { useCase } = setup();
    await expect(useCase.execute(USER, 499, ITEMS)).rejects.toMatchObject({
      code: ErrorCode.POINTS_REDEMPTION_OUT_OF_RANGE,
      details: { minimumPoints: 500, maximumPoints: 97_000 },
    });
  });

  it('refuses points worth more than half the items after the coupon', async () => {
    const { useCase } = setup(5_000);
    await expect(
      useCase.execute(USER, 1_001, Money.of(2_000)),
    ).rejects.toMatchObject({
      code: ErrorCode.POINTS_REDEMPTION_OUT_OF_RANGE,
      details: { minimumPoints: 500, maximumPoints: 1_000 },
    });
    await expect(
      useCase.execute(USER, 1_000, Money.of(2_000)),
    ).resolves.toEqual(Money.of(1_000));
  });

  it('refuses more points than the balance', async () => {
    const { useCase } = setup(600);
    await expect(useCase.execute(USER, 601, ITEMS)).rejects.toMatchObject({
      code: ErrorCode.POINTS_INSUFFICIENT,
      details: { balancePoints: 600 },
    });
  });
});
