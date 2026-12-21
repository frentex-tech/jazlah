import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { InMemoryCampaignRepository } from '../domain/fakes/in-memory-campaign.repository.fake';
import { CAMPAIGN_TEST_CONTENT } from './campaign-test-content.fake';
import { DeleteCampaignUseCase } from './delete-campaign.use-case';

async function setup() {
  const campaigns = new InMemoryCampaignRepository();
  const audit = new InMemoryAuditLog();
  const draft = await campaigns.create(CAMPAIGN_TEST_CONTENT);
  const useCase = new DeleteCampaignUseCase(
    campaigns,
    { run: (work) => work() },
    audit,
  );
  return { campaigns, audit, draft, useCase };
}

describe('DeleteCampaignUseCase', () => {
  it('deletes a draft and audits it', async () => {
    const { campaigns, audit, draft, useCase } = await setup();
    await useCase.execute('admin-1', draft.id, '10.0.0.1');
    expect(campaigns.campaigns.size).toBe(0);
    expect(audit.rows).toMatchObject([{ action: 'campaign.deleted' }]);
  });

  it('keeps a scheduled campaign and refuses a missing one', async () => {
    const { campaigns, draft, useCase } = await setup();
    await campaigns.save({ ...draft, status: 'scheduled' });
    await expect(
      useCase.execute('admin-1', draft.id, '10.0.0.1'),
    ).rejects.toMatchObject({
      code: 'CAMPAIGN_NOT_EDITABLE',
    });
    expect(campaigns.campaigns.size).toBe(1);
    await expect(
      useCase.execute('admin-1', 'nope', '10.0.0.1'),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
