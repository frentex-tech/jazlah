import { AppError } from '@common/errors/app-error';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { InMemoryCampaignRepository } from '../domain/fakes/in-memory-campaign.repository.fake';
import { CAMPAIGN_TEST_CONTENT } from './campaign-test-content.fake';
import { InMemoryCampaignLinks } from '../domain/fakes/in-memory-campaign-links.fake';
import { UpdateCampaignUseCase } from './update-campaign.use-case';

async function setup() {
  const campaigns = new InMemoryCampaignRepository();
  const audit = new InMemoryAuditLog();
  const draft = await campaigns.create(CAMPAIGN_TEST_CONTENT);
  const useCase = new UpdateCampaignUseCase(
    campaigns,
    { run: (work) => work() },
    audit,
    new InMemoryCampaignLinks(),
  );
  return { campaigns, audit, draft, useCase };
}

describe('UpdateCampaignUseCase', () => {
  it('changes only the fields given and audits it', async () => {
    const { audit, draft, useCase } = await setup();
    const saved = await useCase.execute(
      'admin-1',
      draft.id,
      {
        titleEn: 'New',
        link: null,
      },
      '10.0.0.1',
    );
    expect(saved).toEqual({ ...draft, titleEn: 'New', link: null });
    expect(audit.rows).toMatchObject([{ action: 'campaign.updated' }]);
  });

  it('refuses a missing campaign and one no longer a draft', async () => {
    const { campaigns, draft, useCase } = await setup();
    await expect(
      useCase.execute('admin-1', 'nope', {}, '10.0.0.1'),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await campaigns.save({ ...draft, status: 'scheduled' });
    const error: unknown = await useCase
      .execute('admin-1', draft.id, { titleEn: 'x' }, '10.0.0.1')
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ code: 'CAMPAIGN_NOT_EDITABLE' });
  });
});
