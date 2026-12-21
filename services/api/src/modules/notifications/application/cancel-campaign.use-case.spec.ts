import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { InMemoryCampaignRepository } from '../domain/fakes/in-memory-campaign.repository.fake';
import { CAMPAIGN_TEST_CONTENT } from './campaign-test-content.fake';
import { CancelCampaignUseCase } from './cancel-campaign.use-case';

async function setup() {
  const campaigns = new InMemoryCampaignRepository();
  const audit = new InMemoryAuditLog();
  const draft = await campaigns.create(CAMPAIGN_TEST_CONTENT);
  const useCase = new CancelCampaignUseCase(
    campaigns,
    { run: (work) => work() },
    audit,
  );
  return { campaigns, audit, draft, useCase };
}

describe('CancelCampaignUseCase', () => {
  it('cancels a scheduled campaign and audits it', async () => {
    const { campaigns, audit, draft, useCase } = await setup();
    await campaigns.save({ ...draft, status: 'scheduled' });
    expect(
      (await useCase.execute('admin-1', draft.id, '10.0.0.1')).status,
    ).toBe('cancelled');
    expect(audit.rows).toMatchObject([{ action: 'campaign.cancelled' }]);
  });

  it('refuses once sending has started, and a missing campaign', async () => {
    const { campaigns, draft, useCase } = await setup();
    await campaigns.save({ ...draft, status: 'sending' });
    await expect(
      useCase.execute('admin-1', draft.id, '10.0.0.1'),
    ).rejects.toMatchObject({
      code: 'CAMPAIGN_ALREADY_SENT',
    });
    await expect(
      useCase.execute('admin-1', 'nope', '10.0.0.1'),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
