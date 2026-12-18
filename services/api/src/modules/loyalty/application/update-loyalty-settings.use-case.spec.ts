import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { DEFAULT_LOYALTY_SETTINGS } from '../domain/default-loyalty-settings.constants';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { UpdateLoyaltySettingsUseCase } from './update-loyalty-settings.use-case';

describe('UpdateLoyaltySettingsUseCase', () => {
  it('saves the rules and audits the old and new values', async () => {
    const settings = new InMemoryLoyaltySettings();
    const audit = new InMemoryAuditLog();
    const next = { ...DEFAULT_LOYALTY_SETTINGS, pointsPerRiyal: 2 };
    const saved = await new UpdateLoyaltySettingsUseCase(
      settings,
      { run: (work) => work() },
      audit,
    ).execute('admin-1', next);
    expect(saved).toEqual(next);
    expect(settings.settings).toEqual(next);
    expect(audit.rows).toMatchObject([
      {
        actorId: 'admin-1',
        action: 'loyalty.settings.updated',
        entity: 'loyalty_settings',
        entityId: settings.id,
        metadata: { 'before.pointsPerRiyal': 1, 'after.pointsPerRiyal': 2 },
      },
    ]);
  });

  it('keeps the stored charity bonus when the rules leave it out', async () => {
    const settings = new InMemoryLoyaltySettings({
      ...DEFAULT_LOYALTY_SETTINGS,
      charityContributionPoints: 35,
    });
    const older = {
      pointsPerRiyal: 2,
      halalasPerPoint: 1,
      minimumRedeemPoints: 500,
      maxRedeemPercent: 50,
      expiryDays: 365,
      storyPublishedPoints: 50,
      ratingPoints: 20,
      referralPoints: 100,
    };
    const saved = await new UpdateLoyaltySettingsUseCase(
      settings,
      { run: (work) => work() },
      new InMemoryAuditLog(),
    ).execute('admin-1', older);
    expect(saved).toMatchObject({
      pointsPerRiyal: 2,
      charityContributionPoints: 35,
      goldTierPoints: 5_000,
      platinumTierPoints: 15_000,
    });
    expect(settings.settings.charityContributionPoints).toBe(35);
  });

  it('saves new tier thresholds', async () => {
    const settings = new InMemoryLoyaltySettings();
    await new UpdateLoyaltySettingsUseCase(
      settings,
      { run: (work) => work() },
      new InMemoryAuditLog(),
    ).execute('admin-1', {
      ...DEFAULT_LOYALTY_SETTINGS,
      goldTierPoints: 3_000,
      platinumTierPoints: 9_000,
    });
    expect(settings.settings).toMatchObject({
      goldTierPoints: 3_000,
      platinumTierPoints: 9_000,
    });
  });

  it.each([
    ['platinum at gold', { goldTierPoints: 9_000, platinumTierPoints: 9_000 }],
    ['gold alone moved above the stored platinum', { goldTierPoints: 20_000 }],
  ])('refuses %s, saving nothing', async (_case, thresholds) => {
    const settings = new InMemoryLoyaltySettings();
    const audit = new InMemoryAuditLog();
    const rest = {
      pointsPerRiyal: 1,
      halalasPerPoint: 1,
      minimumRedeemPoints: 500,
      maxRedeemPercent: 50,
      expiryDays: 365,
      storyPublishedPoints: 50,
      ratingPoints: 20,
      referralPoints: 100,
    };
    await expect(
      new UpdateLoyaltySettingsUseCase(
        settings,
        { run: (work) => work() },
        audit,
      ).execute('admin-1', { ...rest, ...thresholds }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'platinumTierPoints', constraints: ['aboveGold'] }],
    });
    expect(settings.settings).toEqual(DEFAULT_LOYALTY_SETTINGS);
    expect(audit.rows).toEqual([]);
  });
});
