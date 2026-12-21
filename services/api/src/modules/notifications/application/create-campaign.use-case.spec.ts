import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { InMemoryCampaignRepository } from '../domain/fakes/in-memory-campaign.repository.fake';
import { CAMPAIGN_TEST_CONTENT } from './campaign-test-content.fake';
import { InMemoryCampaignLinks } from '../domain/fakes/in-memory-campaign-links.fake';
import { CreateCampaignUseCase } from './create-campaign.use-case';

describe('CreateCampaignUseCase', () => {
  it('stores a draft and audits it', async () => {
    const campaigns = new InMemoryCampaignRepository();
    const audit = new InMemoryAuditLog();
    const campaign = await new CreateCampaignUseCase(
      campaigns,
      { run: (work) => work() },
      audit,
      new InMemoryCampaignLinks(),
    ).execute('admin-1', CAMPAIGN_TEST_CONTENT, '10.0.0.1');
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
        entityLabel: CAMPAIGN_TEST_CONTENT.titleAr,
        before: null,
        after: {
          titleAr: CAMPAIGN_TEST_CONTENT.titleAr,
          titleEn: CAMPAIGN_TEST_CONTENT.titleEn,
          bodyAr: CAMPAIGN_TEST_CONTENT.bodyAr,
          bodyEn: CAMPAIGN_TEST_CONTENT.bodyEn,
          status: 'draft',
          scheduledAt: null,
        },
        ip: '10.0.0.1',
      },
    ]);
  });

  it('refuses a link to something a customer cannot open, on link.id, and stores nothing', async () => {
    const campaigns = new InMemoryCampaignRepository();
    const links = new InMemoryCampaignLinks();
    links.known.add('product:known');
    const error = await new CreateCampaignUseCase(
      campaigns,
      { run: (work) => work() },
      new InMemoryAuditLog(),
      links,
    )
      .execute(
        'admin-1',
        {
          ...CAMPAIGN_TEST_CONTENT,
          link: { kind: 'category', id: 'missing' },
        },
        '10.0.0.1',
      )
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'link.id', constraints: ['notFound'] }],
    });
    expect(campaigns.campaigns.size).toBe(0);
  });
});
