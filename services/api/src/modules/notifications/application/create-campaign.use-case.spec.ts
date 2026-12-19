import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { InMemoryCampaignRepository } from '../domain/fakes/in-memory-campaign.repository.fake';
import { CAMPAIGN_TEST_CONTENT } from './campaign-test-content.fake';
import { CreateCampaignUseCase } from './create-campaign.use-case';

describe('CreateCampaignUseCase', () => {
  it('stores a draft and audits it', async () => {
    const campaigns = new InMemoryCampaignRepository();
    const audit = new InMemoryAuditLog();
    const campaign = await new CreateCampaignUseCase(
      campaigns,
      { run: (work) => work() },
      audit,
    ).execute('admin-1', CAMPAIGN_TEST_CONTENT);
    expect(campaign).toMatchObject({
      ...CAMPAIGN_TEST_CONTENT,
      status: 'draft',
      scheduledAt: null,
    });
    expect(audit.rows).toEqual([
      {
        actorId: 'admin-1',
        action: 'campaign.created',
        entity: 'campaign',
        entityId: campaign.id,
      },
    ]);
  });
});
