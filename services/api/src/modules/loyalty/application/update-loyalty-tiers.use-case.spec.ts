import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { DEFAULT_LOYALTY_SETTINGS } from '../domain/default-loyalty-settings.constants';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { UpdateLoyaltyTiersUseCase } from './update-loyalty-tiers.use-case';

function setup() {
  const settings = new InMemoryLoyaltySettings({
    ...DEFAULT_LOYALTY_SETTINGS,
    pointsPerRiyal: 3,
  });
  const audit = new InMemoryAuditLog();
  const useCase = new UpdateLoyaltyTiersUseCase(
    settings,
    { run: (work) => work() },
    audit,
  );
  return { settings, audit, useCase };
}

describe('UpdateLoyaltyTiersUseCase', () => {
  it('saves the thresholds, keeps the other rules and audits the change', async () => {
    const { settings, audit, useCase } = setup();
    await expect(
      useCase.execute('admin-1', {
        goldTierPoints: 3_000,
        platinumTierPoints: 9_000,
      }),
    ).resolves.toEqual({ goldTierPoints: 3_000, platinumTierPoints: 9_000 });
    expect(settings.settings).toEqual({
      ...DEFAULT_LOYALTY_SETTINGS,
      pointsPerRiyal: 3,
      goldTierPoints: 3_000,
      platinumTierPoints: 9_000,
    });
    expect(audit.rows).toMatchObject([
      {
        actorId: 'admin-1',
        action: 'loyalty.tiers.updated',
        entity: 'loyalty_settings',
        metadata: {
          'before.goldTierPoints': 5_000,
          'before.platinumTierPoints': 15_000,
          'after.goldTierPoints': 3_000,
          'after.platinumTierPoints': 9_000,
        },
      },
    ]);
  });

  it.each([
    [9_000, 9_000],
    [9_000, 8_999],
  ])(
    'refuses gold %i with platinum %i, saving nothing',
    async (gold, platinum) => {
      const { settings, audit, useCase } = setup();
      await expect(
        useCase.execute('admin-1', {
          goldTierPoints: gold,
          platinumTierPoints: platinum,
        }),
      ).rejects.toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'platinumTierPoints', constraints: ['aboveGold'] }],
      });
      expect(settings.settings.goldTierPoints).toBe(5_000);
      expect(audit.rows).toEqual([]);
    },
  );
});
