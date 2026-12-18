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
});
